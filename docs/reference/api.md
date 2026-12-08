# API

The API is an Express 5 application. Route modules are mounted by prefix in `api/src/app.ts`. Every endpoint is implemented in the module of the same name.

## Conventions

| Convention | Behavior |
| --- | --- |
| Content type | JSON unless the endpoint accepts or returns media bytes. |
| Errors | `{"error":"snake_case_code"}` with the matching HTTP status. |
| Auth cookie | `session`, HttpOnly, SameSite=Lax, 30 days. |
| Origin | Mutating requests must send `Origin` equal to `APP_ORIGIN`. |
| Caching | Most authenticated routes send `Cache-Control: no-store`. |
| Pagination | Opaque base64url cursor, 20 items per page, `nextCursor` when more exist. |
| Rate limits | Per-IP baseline for `/api` and `/auth`, plus per-user write limits. `429` responses include `Retry-After` and `RateLimit-Policy`. |
| Body limits | 16 KiB default, 64 KiB for reports and feed events, 96 KiB for DMs, raw byte limits for media. |
| IDs | UUIDs. Handles are lowercase and match `^[a-z0-9_]{3,32}$`. |

Unknown API paths return `404 {"error":"route_not_found"}`. The web client maps error strings to user-facing trace codes; see [Error codes](error-codes.md).

## Route groups

| Prefix | Module | Responsibility |
| --- | --- | --- |
| `/auth` | `auth.ts` | Sign-in, callback, session, onboarding, terms, navigation, logout, approval stream |
| `/api/me` | `data-export.ts` | Account data export |
| `/api/posts` | `posts.ts` | Create, read, edit, delete, translate, thread, replies, activity, poll voters, link previews |
| `/api/feed` | `feed.ts` | Following feed, feed preferences, client event ingestion, reset |
| `/api/profiles` | `profiles.ts` | Profiles, follows, profile tabs, pins |
| `/api/dms` | `dms.ts`, `dm-socket.ts` | Conversations, messages, devices, envelopes, receipts, reactions, attachments, WebSocket |
| `/api/notifications` | `notifications.ts` | Notification list, read state, push subscriptions |
| `/api/blocks` | `blocks.ts` | Block and unblock accounts |
| `/api/invites` | `invites.ts` | Invite creation, redemption, allowance |
| `/api/topics` | `topics.ts` | Topic lists and topic metadata |
| `/api/search` | `search.ts` | Post and profile search |
| `/api/gifs` | `gif-media.ts` | KLIPY search, selection, and media proxying |
| `/api/post-images` | `post-images.ts` | Post image upload, fetch, delete |
| `/api/drafts` | `post-drafts.ts` | Post drafts |
| `/api/avatars` | `avatars.ts` | Avatar upload, history, removal |
| `/api/banners` | `banners.ts` | Banner upload, crop, external banner URL |
| `/api/voices` | `voices.ts` | Voice recording upload and fetch |
| `/api/voice-chats` | `voice-chats.ts` | Voice chat rooms, presence, invites, moderation |
| `/api/connections` | `connections.ts` | GitHub, Discord, Twitch, Steam profile connections |
| `/api/github` | `github.ts` | GitHub connection and contribution data |
| `/api/domains` | `domains.ts` | Domain Connect |
| `/api/paints` | `paints.ts` | Name paint catalog and selection |
| `/api/advent` | `advent.ts` | Advent calendar doors and rewards |
| `/api/celebrations` | `celebrations.ts` | Seasonal celebration state |
| `/api/changelog` | `changelog.ts` | Release notes and seen state |
| `/api/reports` | `reports.ts` | User reports and report status |
| `/api/moderation` | `moderation.ts` | User-facing moderation actions and appeals |
| `/api/legal` | `legal.ts` | Imprint, privacy, terms, feed explanation |
| `/api/contact` | `contact.ts` | Contact form |
| `/api/admin` | `admin.ts` | Staff dashboard API. Requires `admin` or `moderator`. |
| `/api/og` | `og.ts` | Post and profile Open Graph pages and images |
| `/api/live` | `live.ts` | Feed SSE stream |
| `/webhooks/livekit` | `voice-chats.ts` | LiveKit room events |
| `/webhooks/cns` | `auth/webhook.ts` | Identity provider account events |

Health routes are mounted at the root:

| Route | Purpose |
| --- | --- |
| `/live` | Liveness |
| `/ready` | Readiness |
| `/health` | Dependency health |
| `/api/status` | Public minimal status |

## Examples

Read the latest feed:

```http
GET /api/posts?cursor=<opaque>
```

Create a post:

```http
POST /api/posts
Origin: https://ysocial.example
Content-Type: application/json

{
  "content": "text",
  "topics": ["example"],
  "id": "<client-generated-uuid>"
}
```

Read a thread:

```http
GET /api/posts/<uuid>/thread
```

Stream feed events:

```http
GET /api/live
Accept: text/event-stream
```

Connect the DM socket:

```text
GET /api/dms/live
Upgrade: websocket
Origin: https://ysocial.example
Cookie: session=<token>
```

## Error handling

The global error handler maps:

| Condition | Response |
| --- | --- |
| `AuthError` | Its status and code |
| PostgreSQL unique violation `23505` | `409 {"error":"Handle is already taken"}` |
| Invalid JSON | `400 {"error":"Invalid JSON body"}` |
| Body too large | `413 {"error":"Request body is too large"}` |
| Unknown | `500 {"error":"Internal server error"}` |

Unhandled errors are logged as `request_failed` with the database error code when present. The response does not include internal details.

## Client mapping

The web client in `web/src/lib/api.ts` maps each known API error string to a trace code in the `traceCodes` table. Unlisted errors receive a stable hash-derived code between 9000 and 9999. Add new API error strings to that table in the matching range.
