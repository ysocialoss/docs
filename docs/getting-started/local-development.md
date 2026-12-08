# Local development

The API and web client are separate projects. Start PostgreSQL, apply migrations, then run each process in its own terminal.

## 1. Start PostgreSQL

From the repository root:

```sh
docker compose up -d postgres
```

The container listens on `127.0.0.1:5432`. The data volume persists across restarts.

## 2. Configure and start the API

```sh
cd api
cp env.sample .env
```

Set at least `SESSION_ENCRYPTION_KEY`. The value is 32 random bytes as 64 hex characters:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Then install, migrate, and start:

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

`pnpm dev` runs `node --inspect --watch-path=./ src/app.ts` on port 3100. The API validates its environment at import time and refuses to start if the configuration is inconsistent.

At startup the API checks that the schema contains the expected tables, columns, and indexes. If migrations have not run, it exits with an error instead of serving requests against an incomplete database.

### Sign-in

Public content is readable without an account. Sign-in requires a CNS-compatible OpenID Connect client:

1. Register `http://localhost:3000/auth/callback` as a redirect URI.
2. Set `CNS_CLIENT_ID`, `CNS_DISCOVERY_URL`, `CNS_LOGIN_URL`, and `CNS_API_ORIGIN` in `api/.env`.
3. Set `SESSION_ENCRYPTION_KEY`.

For the admin dashboard, register `http://localhost:3200/auth/callback` separately and set `ADMIN_ORIGIN=http://localhost:3200`.

### Image uploads

Avatar, banner, and post image endpoints call the moderation service. Start it before testing uploads:

```sh
cd nsfwcheck
OPENAI_API_KEY=sk-... uvicorn main:app --host 127.0.0.1 --port 8000
```

The API defaults `NSFW_CHECK_URL` to `http://127.0.0.1:8000` in development. Without a reachable scanner, image endpoints return `503 post_image_check_unavailable`.

### Voice chats

The development LiveKit configuration is at the repository root:

```sh
docker compose up -d livekit
```

`api/env.sample` already contains the matching key, secret, and WebSocket URL. Voice chats stay disabled when `LIVEKIT_URL` is empty.

## 3. Start the web client

```sh
cd web
pnpm install --frozen-lockfile
pnpm dev
```

The development server runs on port 3000. It proxies `/api`, `/auth`, and the DM WebSocket to `127.0.0.1:3100`. Override the API address with `API_URL`.

## 4. Start the admin dashboard

```sh
cd web-admin
pnpm install --frozen-lockfile
pnpm dev
```

The dashboard runs on port 3200. Admin routes require a staff role. Grant it with a direct database update:

```sql
UPDATE users
SET role = 'admin', approved_at = COALESCE(approved_at, now())
WHERE handle = 'your_handle';
```

Both `admin` and `moderator` can read the dashboard. Only `admin` can perform destructive actions.

## Verification

| Check | Expected |
| --- | --- |
| `curl http://127.0.0.1:3100/live` | `{"status":"ok"}` |
| `curl http://127.0.0.1:3100/ready` | `200` with a database check |
| `curl http://127.0.0.1:3100/api/status` | `200` when the database is reachable |
| `http://localhost:3000` | Web client loads and lists public posts |
| `http://localhost:3200` | Admin sign-in page loads |

## Common failures

| Symptom | Cause |
| --- | --- |
| `Database schema is missing` at startup | Run `pnpm db:migrate` in `api`. |
| `Production requires an HTTPS APP_ORIGIN` | `NODE_ENV=production` with a non-HTTPS origin or no session key. Use `development` locally. |
| `provider_unavailable` on sign-in | The CNS discovery or token endpoint is unreachable, or its URLs are not HTTPS in production. |
| Image upload returns `503` | `nsfwcheck` is not running or `NSFW_CHECK_URL` is wrong. |
| API returns `invalid_origin` | The browser `Origin` header does not match `APP_ORIGIN`. |
