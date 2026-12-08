# Environment variables

This page lists the variables read by each component. Defaults are the values applied by the code when the variable is absent. A blank value is treated as unset for optional integrations.

## API: core

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production`. Production adds HTTPS and secret checks. |
| `PORT` | `3100` | HTTP listen port. |
| `DATABASE_URL` | none | Required PostgreSQL URL. |
| `APP_ORIGIN` | `http://localhost:3000` | Public web origin. Normalized to its origin. |
| `ADMIN_ORIGIN` | none | Admin dashboard origin. Admin login is disabled without it. |
| `APP_REDIRECT_URIS` | none | Comma-separated redirect URIs native apps may sign in with, such as `ysocial://auth/callback`. App login is disabled without it. |
| `DATABASE_POOL_MAX` | `10` | Per process. |
| `DATABASE_STATEMENT_TIMEOUT_MS` | `30000` | Query timeout. |
| `SHUTDOWN_DRAIN_MS` | `0` | Delay after draining before closing the server. Production uses `5000`. |
| `SHUTDOWN_TIMEOUT_MS` | `20000` | Hard shutdown deadline. |
| `CHANGELOG_SHOW_UNRELEASED` | `false` | Show unreleased changelog entries as coming soon. |

## API: authentication

| Variable | Default | Notes |
| --- | --- | --- |
| `SESSION_ENCRYPTION_KEY` | none | 64 hex characters. Required in production. Encrypts provider tokens at rest. |
| `CNS_CLIENT_ID` | `ysocial` | OAuth client ID. |
| `CNS_DISCOVERY_URL` | `https://api.cns.ad/.well-known/openid-configuration` | Must be HTTPS in production. |
| `CNS_LOGIN_URL` | `https://accounts.cns.ad/login` | Must be HTTPS in production. |
| `CNS_API_ORIGIN` | `https://api.cns.ad` | Must be HTTPS in production. |
| `CNS_WEBHOOK_SECRET` | none | Enables verification of provider webhooks. |

## API: access and limits

| Variable | Default | Notes |
| --- | --- | --- |
| `INVITES_PER_USER` | `3` | 0 to 1000. |
| `RATE_LIMITS_ENABLED` | `true` | Counters live in PostgreSQL. |
| `RATE_LIMIT_IP_PER_MINUTE` | `600` | Applies to `/api` and `/auth`. |
| `TRUST_PROXY` | none | Hop count, or a comma-separated list of trusted IPs, CIDRs, and names. |
| `CLIENT_IP_HEADER` | none | Example: `CF-Connecting-IP`. Read only when the peer is private. |
| `LIVE_MAX_STREAMS` | `2000` | SSE and WebSocket streams per process. |
| `IMAGE_WORK_CONCURRENCY` | `1` | 1 to 4. |
| `IMAGE_WORK_QUEUE` | `8` | 0 to 64. |
| `IMAGE_WORK_WAIT_MS` | `20000` | 0 to 120000. |
| `VOICE_CHAT_MAX_PARTICIPANTS` | `50` | 2 to 500. |

## API: media and storage

| Variable | Default | Notes |
| --- | --- | --- |
| `R2_ACCOUNT_ID` | none | 32 hex characters. All four R2 values are required together. |
| `R2_BUCKET` | none | Private bucket name. |
| `R2_ACCESS_KEY_ID` | none | Bucket-scoped token. |
| `R2_SECRET_ACCESS_KEY` | none | Server only. |
| `NSFW_CHECK_URL` | development: `http://127.0.0.1:8000`; production: in-cluster service | Image screening endpoint. |
| `PHOTODNA_URL` | none | Optional hash matching endpoint. |
| `PHOTODNA_KEY` | none | Required with `PHOTODNA_URL`. |

The R2 endpoint is always `https://<account-id>.eu.r2.cloudflarestorage.com`. Region and endpoint are not configurable.

## API: optional integrations

| Variable | Default | Notes |
| --- | --- | --- |
| `KLIPY_API_KEY` | none | Enables GIF search. |
| `TRANSLATE_URL` | none | HTTP or HTTPS LibreTranslate base URL. |
| `TRANSLATE_API_KEY` | none | Optional LibreTranslate key. |
| `GITHUB_CLIENT_ID` | none | GitHub OAuth app. |
| `GITHUB_CLIENT_SECRET` | none | GitHub OAuth app. |
| `GITHUB_PUBLIC_READ_TOKEN` | none | Optional token for higher public contribution quota. |
| `DISCORD_CLIENT_ID` | none | Discord connection. |
| `DISCORD_CLIENT_SECRET` | none | Discord connection. |
| `TWITCH_CLIENT_ID` | none | Twitch connection. |
| `TWITCH_CLIENT_SECRET` | none | Twitch connection. |
| `STEAM_API_KEY` | none | Steam connection. |
| `DOMAIN_CONNECT_PRIVATE_KEY` | none | PEM key with `\n` escapes for Domain Connect signing. |
| `VAPID_PUBLIC_KEY` | none | Web Push public key. All three VAPID values are required together. |
| `VAPID_PRIVATE_KEY` | none | Server only. |
| `VAPID_SUBJECT` | none | Contact URI, for example `https://ysocial.cc`. |
| `LIVEKIT_URL` | none | Browser-facing `ws://` or `wss://` URL. Production requires `wss://`. |
| `LIVEKIT_API_URL` | derived from `LIVEKIT_URL` | Override for an in-cluster HTTP address. |
| `LIVEKIT_API_KEY` | none | Required when `LIVEKIT_URL` is set. |
| `LIVEKIT_API_SECRET` | none | At least 32 characters. Required when `LIVEKIT_URL` is set. |

## API: legal

| Variable | Default | Notes |
| --- | --- | --- |
| `OPERATOR_NAME` | none | Imprint operator. |
| `OPERATOR_ADDRESS` | none | Lines separated by `|`. |
| `OPERATOR_EMAIL` | none | Imprint contact. |
| `PRIVACY_EMAIL` | `OPERATOR_EMAIL` | Privacy contact. |
| `ABUSE_EMAIL` | `OPERATOR_EMAIL` | Abuse contact. |

## Web container

| Variable | Default | Notes |
| --- | --- | --- |
| `SITE_ADDRESS` | `:8080` | Listen address or public domain with automatic HTTPS. |
| `AUTO_HTTPS` | `off` | `on` lets Caddy manage certificates. |
| `API_UPSTREAM` | `api:3100` | API address reachable from Caddy. |
| `WEB_ROOT` | `/srv` | Built SPA directory in the image. |
| `LIVEKIT_ORIGIN` | none | Added to the `connect-src` CSP directive. |
| `XDG_DATA_HOME` | `/tmp/caddy-data` | Writable Caddy state. |
| `XDG_CONFIG_HOME` | `/tmp/caddy-config` | Writable Caddy state. |

During development, Vite reads `API_URL` and defaults to `http://127.0.0.1:3100`.

## Admin container

| Variable | Default | Notes |
| --- | --- | --- |
| `SITE_ADDRESS` | `:8080` | Listen address. |
| `AUTO_HTTPS` | `off` | Caddy certificate management. |
| `API_URL` | `http://127.0.0.1:3100` | API address. The admin Caddyfile uses `API_URL`, not `API_UPSTREAM`. |
| `WEB_ROOT` | `/srv` | Built SPA directory. |

The admin development server uses the same `API_URL` variable.

## nsfwcheck

| Variable | Default | Notes |
| --- | --- | --- |
| `OPENAI_API_KEY` | none | Required. The service refuses to start without it. |
| `OPENAI_MODERATION_MODEL` | `omni-moderation-2024-09-26` | Moderation model. |
| `NSFW_THRESHOLD` | `0.5` | Score at which `is_nsfw` becomes true. |
| `GORE_THRESHOLD` | `0.5` | Score at which `is_gore` becomes true. |
| `OPENAI_MODERATION_DEADLINE` | `12` | Seconds for retries and the verdict. Keep below the API's 15 second wait. |

## transcription

| Variable | Default | Notes |
| --- | --- | --- |
| `TRANSCRIPTION_TOKEN` | none | Required bearer token. |
| `TRANSCRIBE_MODEL` | `large-v3-turbo` | Any multilingual faster-whisper model. The `.en` models are not suitable for auto-detection. |
| `TRANSCRIBE_DEVICE` | `cuda` | `cpu` only for development. |
| `TRANSCRIBE_COMPUTE_TYPE` | `int8` | Must be supported by the GPU. Pascal supports `int8`. |
| `TRANSCRIBE_BEAM_SIZE` | `5` | Use `1` when VRAM is tight. |
| `TRANSCRIBE_MODEL_DIR` | Hugging Face cache | `/models` in the Docker image. |

## Production constraints

The API refuses to start when:

- `NODE_ENV=production` and `APP_ORIGIN` is not HTTPS.
- `NODE_ENV=production` and `SESSION_ENCRYPTION_KEY` is missing or not 64 hex characters.
- `NODE_ENV=production` and `ADMIN_ORIGIN` is set but not HTTPS.
- `NODE_ENV=production` and any CNS endpoint is not HTTPS.
- `LIVEKIT_URL` is set without `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`.
- `NODE_ENV=production` and `LIVEKIT_URL` is not `wss://`.
- Only some of the four R2 values are set.
