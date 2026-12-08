# Authentication

ysocial delegates authentication to a CNS-compatible OpenID Connect provider. The API owns the session but never stores passwords.

## Sign-in flow

1. The browser opens `GET /auth/login` or `GET /auth/admin/login`.
2. The API generates a state value, a PKCE verifier, and a nonce. It stores a hash of the state and a hash of a browser-binding cookie in `oauth_transactions`, then redirects to `CNS_LOGIN_URL`.
3. The provider redirects to `GET /auth/callback` with a code.
4. The API matches the state and browser cookie, consumes the transaction, exchanges the code at the provider token endpoint, and verifies the ID token against the provider JWKS.
5. The API upserts the identity in `auth_identities`, creates an `auth_sessions` row, encrypts the provider tokens with `SESSION_ENCRYPTION_KEY`, and sets the `session` cookie.
6. A new identity without a linked user is redirected to onboarding. An existing user goes to `/`.

The admin flow uses the same routes with `/auth/admin/` prefixes and `ADMIN_ORIGIN`. It requests the `users:read` scope in addition to `openid profile`. If `ADMIN_ORIGIN` is unset, admin login returns `503 admin_login_not_configured`.

## Native app sign-in

Native apps can't receive the `session` cookie, so they sign in with a one-time code and use a bearer token. The shared client (`AppLogin`, `AuthApi.exchangeLoginCode`) implements the app side.

1. The app creates a PKCE verifier and opens `GET /auth/login?app_redirect=<uri>&code_challenge=<S256 challenge>` in a browser tab (Custom Tab, `ASWebAuthenticationSession`). `app_redirect` must be listed in `APP_REDIRECT_URIS`, otherwise the API returns `400 invalid_app_redirect`. The admin login doesn't accept it.
2. The provider flow is the same as on the web, including the callback on `APP_ORIGIN`. The callback doesn't create a session or touch the browser's own session cookie. It stores the finished login in `app_login_codes` and redirects to `<app_redirect>?code=<code>`, adding `onboarding=1` for a new identity. Failures redirect to `<app_redirect>?error=<code>`.
3. The app posts `{ code, codeVerifier }` to `POST /auth/app/token`. The code is single use, expires after one minute, and is consumed even when the verifier is wrong. On success the API creates the session and returns `{ token, expiresAt }`. Failures return `400 invalid_login_code`.
4. The app sends `Authorization: Bearer <token>` on every request. The token is a session like the cookie: same table, lifetime, refresh, and revocation. `POST /auth/logout` with the header ends it.

When a request has an `Authorization` header, the API reads the session only from it and ignores the cookie. Such requests don't need the `Origin` header: a cross-site page can't make a browser attach it, so the CSRF check doesn't apply. Staff routes (`/api/admin`, `/auth/admin/logout`) accept only the cookie and always check `ADMIN_ORIGIN`.

The DM WebSocket (`/api/dms/live`) accepts the bearer token the same way. The feed stream (`/api/live`) reads it like any other request.

## Session cookie

| Property | Value |
| --- | --- |
| Name | `session` |
| Value | 32 random bytes, sent as-is. Only a SHA-256 hash is stored in `auth_sessions`. |
| Lifetime | 30 days |
| `HttpOnly` | Yes |
| `SameSite` | `Lax` |
| `Secure` | Yes when the origin is HTTPS |
| `Path` | `/` |

The cookie is not a JWT. Every authenticated request reads `auth_sessions`, which allows the server to revoke sessions immediately.

Provider access tokens are refreshed when `refreshAfter` passes. A successful refresh rotates the stored token set. A provider `401` deletes the session. Other failures are retried with exponential backoff, capped at one minute, and the request returns `503 provider_unavailable`.

`session_version` on the identity and session invalidates sessions when an account is reconciled or removed. A mismatch deletes the session and treats the request as anonymous.

## Guards

| Guard | Accepts | Used for |
| --- | --- | --- |
| `readViewerId` | Optional session; provider outages degrade to anonymous | Public reads |
| `requireSessionUser` | Any valid session with an onboarded user | Account settings, approval stream |
| `requireProfileOwner` | Session user, including accounts awaiting approval, but not banned | Profile edits, navigation settings |
| `requireApprovedUser` | Session user with `approvedAt`, not banned | Normal reads and writes |
| `requireUser` | Approved user plus an `Origin` header matching `APP_ORIGIN` | Mutating requests |

Browsers omit `Origin` on same-origin GET requests, so read guards do not require it. Mutations do. This is the CSRF control, combined with `SameSite=Lax`.

## Onboarding, waitlist, and invites

`POST /auth/profile` creates the user row. It requires a valid handle, acceptance of the current terms, and age confirmation.

- Accounts start without `approvedAt` unless they redeemed an invite during onboarding.
- Waitlisted accounts can read and edit their own profile but cannot write posts, messages, or other content.
- Staff approve accounts from the admin waitlist. Approval takes effect through the account change notification and the approval SSE stream.
- Invite links carry a code through the OAuth state. `redeemInvite` marks the invite used and approves the new account.
- `INVITES_PER_USER` sets the default allowance. Staff can override it per user.

## Bans and deletion

- A ban sets `banned_at` and a reason. Writes are rejected with `403 account_banned`, and posts are hidden from feeds and profiles.
- Unban clears the ban and restores visibility.
- Account removal anonymizes the account and deletes content according to `user-removal.ts`. The identity can sign up again and re-enter the waitlist.
- `deleted_accounts` records the identity data needed to prevent reuse and to answer legal requests.

## Provider webhooks

`POST /webhooks/cns` receives account state changes from the provider. The API records the event in `cns_webhook_events`, updates the identity, and bumps `session_version` where required. `CNS_WEBHOOK_SECRET` verifies the request when configured. The handler is mounted before the JSON body parser because it reads the raw body for signature verification.

## Admin authorization

The `users.role` column controls dashboard access. `admin` and `moderator` can read the dashboard. Destructive actions such as permanent removal and role changes require `admin`. The dashboard refuses to change the signed-in user's own role and protects the reserved admin role.

Grant access directly in the database during setup:

```sql
UPDATE users
SET role = 'admin', approved_at = COALESCE(approved_at, now())
WHERE handle = 'your_handle';
```

## Logout

`POST /auth/logout` and `POST /auth/admin/logout` delete the session row, clear the cookie, and best-effort call the provider logout endpoint. A provider failure is logged as `cns_logout_unavailable` and does not fail the local logout.
