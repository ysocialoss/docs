# Architecture

ysocial is a set of services around one PostgreSQL database. The API is the only component that reads and writes application data. Clients reach it through Caddy, which also serves the web build.

## Runtime view

```text
Browser / Android
       |
       | HTTPS
       v
   Caddy (web)
   |          |
   |          +--> static SPA files (dist)
   |
   +--> /api, /auth, /webhooks
              |
              v
        ysocial-api (Express)
        |       |       |       |
        |       |       |       +--> LiveKit HTTP API
        |       |       +----------> R2 (media objects)
        |       +------------------> CNS identity provider
        +--------------------------> PostgreSQL
```

The API also calls optional services:

| Service | Used for | Configuration |
| --- | --- | --- |
| CNS-compatible OpenID Connect provider | Sign-in, token refresh, account state webhooks | `CNS_*` |
| Cloudflare R2 | Avatars, banners, post images, voice audio, attachments, rejected uploads | `R2_*` |
| `nsfwcheck` | Image screening before storage | `NSFW_CHECK_URL` |
| LiveKit | Voice chat rooms and webhooks | `LIVEKIT_*` |
| KLIPY | GIF search and selection | `KLIPY_API_KEY` |
| LibreTranslate | Post translation | `TRANSLATE_URL` |
| Web Push | Browser push notifications | `VAPID_*` |
| PhotoDNA | Optional hash matching for known CSAM | `PHOTODNA_*` |

## Request path

1. Caddy terminates HTTP on the container port. TLS is normally terminated by the ingress or a Cloudflare Tunnel in front of it.
2. Requests to `/api`, `/auth`, and `/webhooks` are reverse proxied to the API without stripping the prefix.
3. Other paths serve files from the built SPA. Unknown paths fall back to `index.html` so client routes work.
4. Caddy rewrites requests from social crawlers for `/posts/<uuid>` and `/@handle` to the API's Open Graph endpoints. If those fail, it falls back to the SPA.

The API applies these middleware layers in order:

- Health routes (`/live`, `/ready`, `/health`, `/api/status`) before startup gating.
- Startup gating that returns `503` for API paths until migrations and dependency checks have completed.
- Per-IP rate limiting for `/api` and `/auth`.
- Webhook routes, which use their own body handling and, for LiveKit and CNS, their own authentication.
- JSON body parsing. The default limit is 16 KiB; DM routes allow 96 KiB and report and feed event routes allow 64 KiB.
- Route modules mounted by prefix.
- A JSON 404 for unknown API paths.
- A single error handler that maps known errors to JSON responses and hides internal details.

## State

PostgreSQL holds all persistent application state. The API uses Drizzle ORM for queries and migrations. Important groups of tables:

| Group | Examples |
| --- | --- |
| Identity and access | `auth_identities`, `auth_sessions`, `oauth_transactions`, `users`, `user_handles`, `invites` |
| Posts and social graph | `posts`, `post_images`, `post_likes`, `post_reposts`, `post_saves`, `post_topics`, `user_follows`, `profile_pins`, `polls` |
| Direct messages | `dm_devices`, `dm_conversations`, `dm_members`, `dm_messages`, `dm_receipts`, `dm_attachments` |
| Notifications and push | `notifications`, `push_subscriptions`, `push_deliveries` |
| Moderation | `reports`, `moderation_decisions`, `moderation_appeals`, `moderation_activity`, `post_image_flags`, `csam_incidents` |
| Operations | `rate_limits`, `voice_jobs`, `media_deletions`, `feed_events`, `github_contribution_jobs` |

Media objects live in R2. The database stores object keys and metadata, not image bytes. Uploads are staged first and become visible only after the owning transaction claims them.

## Background work

The API runs several loops inside each process. Work that must not run twice across replicas uses database leases or advisory locks.

| Loop | Responsibility |
| --- | --- |
| Media cleanup | Deletes expired staged uploads and processes queued media deletions |
| Post image cleanup | Removes orphaned post images and rejected-image flags |
| Voice jobs | Normalizes and transcodes uploaded audio, at most two jobs per pod |
| Push delivery | Sends queued Web Push messages and removes expired subscriptions |
| Live events | Listens on PostgreSQL `LISTEN` channels and fans events out to open streams |
| GitHub refresh | Refreshes connected GitHub contribution data |
| Retention | Deletes data past its retention window |
| Voice chat sweeper | Ends empty or invalid rooms and removes banned participants |
| Memory monitor | Emits memory pressure logs and shuts down before the container limit is hit |

No external queue or scheduler is required. The database is the queue.

## Realtime

There are two realtime channels:

- **Server-sent events** at `GET /api/live` for feed inserts and changed posts, and at `GET /auth/approval/live` for waitlist approval. The API listens to PostgreSQL notification channels and broadcasts to open responses. `LIVE_MAX_STREAMS` caps concurrent streams per process.
- **WebSocket** at `GET /api/dms/live` for DM updates and typing indicators. Connections are authenticated with the session cookie and checked against the expected origin. Each account can hold up to 12 connections; the process accepts up to `LIVE_MAX_STREAMS` total.

Because PostgreSQL carries the notifications, replicas do not need to share memory or a message broker. A client can connect to any replica.

## Clients

The web client is a React single-page application. Vite proxies `/api`, `/auth`, and the DM WebSocket during development. In production, Caddy serves the build and proxies those paths.

The Android client uses Kotlin and Jetpack Compose. Shared API contracts and authentication live in the Kotlin Multiplatform module in `shared`, which targets Android, iOS, and JavaScript.

## Failure behavior

- Liveness (`/live`) does not check dependencies, so a database outage does not restart every pod.
- Readiness (`/ready`) checks the database and returns `503` while the process is draining.
- `/health` checks the database, R2, KLIPY, and the identity provider, and reports `degraded` when the API is usable but an optional dependency is not.
- Authentication reads tolerate a temporary identity provider outage for public content and return cached session data where possible.
- Optional features are hidden or disabled when their configuration is absent.
