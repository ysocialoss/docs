# Configuration

The API reads `api/.env` and validates it with Zod before creating the server. The file is optional in the sense that the process can inherit variables from the environment, but a development checkout normally uses `.env`.

Start from `api/env.sample`. The complete variable list is in [Environment variables](../reference/environment.md).

## Required values

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Must use the `postgres:` or `postgresql:` scheme. |
| `APP_ORIGIN` | Public origin of the web client. Used for cookies, origin checks, and OAuth redirects. Defaults to `http://localhost:3000`. |

Production additionally requires:

- `NODE_ENV=production`
- An HTTPS `APP_ORIGIN`
- `SESSION_ENCRYPTION_KEY` as 64 hex characters

`ADMIN_ORIGIN` is optional. If it is unset, admin sign-in answers `503 admin_login_not_configured`. If set in production, it must be HTTPS.

## Database

| Variable | Default | Notes |
| --- | --- | --- |
| `DATABASE_URL` | none | Required. |
| `DATABASE_POOL_MAX` | `10` | Per API replica. Keep `replicas * pool` below PostgreSQL `max_connections`. |
| `DATABASE_STATEMENT_TIMEOUT_MS` | `30000` | Applied to queries. |

Migrations are not run by the API process. Locally, `pnpm db:migrate` invokes Drizzle Kit. Containers and the Kubernetes init container run `node src/db/migrate.ts`, which takes a PostgreSQL advisory lock so replicas do not race. Both apply the SQL files in `api/drizzle`.

## Sessions and authentication

| Variable | Purpose |
| --- | --- |
| `SESSION_ENCRYPTION_KEY` | Encrypts provider tokens stored in `auth_sessions`. Required in production. Changing it invalidates stored provider tokens. |
| `CNS_CLIENT_ID` | OAuth client ID. |
| `CNS_DISCOVERY_URL` | OpenID Connect discovery document. |
| `CNS_LOGIN_URL` | Login page URL. |
| `CNS_API_ORIGIN` | Base URL for token refresh and provider API calls. |
| `CNS_WEBHOOK_SECRET` | Verifies provider account state webhooks. Optional. |

All CNS endpoints must be HTTPS in production. The API fetches the discovery document, caches it for ten minutes, and verifies ID tokens against the published JWKS.

## Media storage

`R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` must be set together or left all empty.

- The endpoint is derived as `https://<account-id>.eu.r2.cloudflarestorage.com`. There is no configurable endpoint or region hint.
- The bucket is private. Objects are served through the API.
- When storage is unconfigured, upload endpoints return `503 avatar_storage_not_configured`.
- Use a bucket-scoped Object Read and Write token. Do not expose these values to `web`.

## Optional integrations

| Feature | Variables | Behavior when unset |
| --- | --- | --- |
| Image screening | `NSFW_CHECK_URL` | Development defaults to `http://127.0.0.1:8000`; production defaults to the in-cluster service. Image uploads fail if no scanner answers. |
| GIF search | `KLIPY_API_KEY` | GIF search and selection are disabled. |
| Translation | `TRANSLATE_URL`, `TRANSLATE_API_KEY` | Translate actions are hidden. |
| Voice chats | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Voice chats are disabled. Setting the URL requires the key and secret. Production requires `wss://`. |
| Push notifications | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | In-app notifications continue; push is disabled. |
| GitHub profile data | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_PUBLIC_READ_TOKEN` | GitHub connections are disabled. |
| Discord and Twitch connections | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` | The corresponding Connect button is disabled. |
| Steam connection | `STEAM_API_KEY` | The Steam Connect button is disabled. |
| Domain Connect | `DOMAIN_CONNECT_PRIVATE_KEY` | Domain Connect is disabled. |
| Hash matching | `PHOTODNA_URL`, `PHOTODNA_KEY` | Hash matching is disabled and the legal pages omit it. |
| Operator details | `OPERATOR_NAME`, `OPERATOR_ADDRESS`, `OPERATOR_EMAIL`, `PRIVACY_EMAIL`, `ABUSE_EMAIL` | Legal pages cannot be completed for production use. |

## Limits and proxies

| Variable | Default | Notes |
| --- | --- | --- |
| `RATE_LIMITS_ENABLED` | `true` | Counters live in PostgreSQL and are shared by replicas. |
| `RATE_LIMIT_IP_PER_MINUTE` | `600` | Applies to every request under `/api` and `/auth`. |
| `INVITES_PER_USER` | `3` | Default invite allowance for members. |
| `TRUST_PROXY` | empty | Hop count, or a comma-separated list of IPs, CIDRs, and names that Express should trust for `req.ip`. |
| `CLIENT_IP_HEADER` | empty | Header carrying the real client IP, read only when the peer is a private address. |
| `LIVE_MAX_STREAMS` | `2000` | Concurrent SSE and WebSocket streams per process. |
| `IMAGE_WORK_CONCURRENCY` | `1` | Concurrent memory-heavy image jobs per replica. |
| `IMAGE_WORK_QUEUE` | `8` | Bounded wait queue for image jobs. |
| `IMAGE_WORK_WAIT_MS` | `20000` | Maximum time a request waits for an image slot. |
| `VOICE_CHAT_MAX_PARTICIPANTS` | `50` | Should not exceed the LiveKit room limit. |
| `SHUTDOWN_DRAIN_MS` | `0` | Delay between draining readiness and closing the server. Production uses `5000`. |
| `SHUTDOWN_TIMEOUT_MS` | `20000` | Hard limit for in-flight requests after shutdown starts. |

If rate limit counters cannot be written, requests are allowed through. The API logs `rate_limit_unavailable` instead of failing closed.

## Web server

The web container is configured through Caddy environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_ADDRESS` | `:8080` | Listen address, or a domain when `AUTO_HTTPS=on`. |
| `AUTO_HTTPS` | `off` | Let Caddy manage certificates. Use only on a standalone host. |
| `API_UPSTREAM` | `api:3100` | API address reachable from Caddy. |
| `WEB_ROOT` | `/srv` | Built SPA directory. |
| `LIVEKIT_ORIGIN` | empty | Added to the `connect-src` CSP directive. |

## Worker configuration

`nsfwcheck` requires `OPENAI_API_KEY`. Its optional variables control thresholds, the model, and the upstream deadline. See [Environment variables](../reference/environment.md).

`transcription` requires `TRANSCRIPTION_TOKEN` and an NVIDIA GPU for the default configuration. Its model, device, compute type, beam size, and model directory are controlled by `TRANSCRIBE_*` variables.
