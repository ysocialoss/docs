# Deployment

The project ships three containers and a reference Kubernetes deployment. The containers can also run on a single host behind Caddy.

## Images

| Image | Build | Serves |
| --- | --- | --- |
| `ysocial-api` | `docker build -t ysocial-api ./api` | HTTP and WebSocket API on port 3100 |
| `ysocial-api-migrate` | `docker build --target migrate -t ysocial-api-migrate ./api` | Runs migrations and exits |
| `ysocial-web` | `docker build -t ysocial-web ./web` | Static web build through Caddy on port 8080 |
| `ysocial-admin` | `docker build -t ysocial-admin ./web-admin` | Static admin build through Caddy on port 8080 |

The API runtime image contains production dependencies and source. It runs as the unprivileged `node` user. The web and admin images run as uid 1001 with a read-only root filesystem, no Linux capabilities, and a writable `/tmp` for Caddy state.

## Single host

1. Start PostgreSQL 18 and apply migrations with the same environment the API will use.
2. Start the API on port 3100. Keep that port private.
3. Start the web container and point `API_UPSTREAM` at the API.
4. Terminate TLS at the ingress or let Caddy manage certificates with `AUTO_HTTPS=on` and a public `SITE_ADDRESS`.

```sh
docker network create ysocial

docker run --rm --network ysocial --env-file ./api/.env ysocial-api-migrate
docker run -d --name api --network ysocial --env-file ./api/.env ysocial-api
docker run -d --name web --network ysocial -p 3000:8080 ysocial-web
```

The web container proxies `/api`, `/auth`, and `/webhooks` to `api:3100`. The admin container proxies `/api`, `/auth`, and `/health` to its `API_URL`.

Set `APP_ORIGIN` to the public web origin, `ADMIN_ORIGIN` to the admin origin, and `NODE_ENV=production`. Production validation rejects non-HTTPS origins and a missing `SESSION_ENCRYPTION_KEY`.

## Kubernetes reference

`fleet` is a Flux repository with `apps/base`, `apps/staging`, and `apps/production` overlays. Only `ysocial-api`, `ysocial-web`, and `ysocial-admin` are part of this system; the repository also deploys unrelated applications.

The API overlay includes:

- Two replicas with rolling updates, `maxSurge: 1`, `maxUnavailable: 0`, and pod topology spreading.
- An init container that runs the same image with `node src/db/migrate.ts`. The migration runner takes a PostgreSQL advisory lock, so replicas starting together apply migrations exactly once.
- Startup, liveness, and readiness probes:
  - `/live` for startup and liveness. It has no dependencies.
  - `/ready` for readiness. It checks the database and returns `503` while draining.
- A `preStop` sleep of 10 seconds, `SHUTDOWN_DRAIN_MS=5000`, and `SHUTDOWN_TIMEOUT_MS=20000`. The pod termination grace period is 45 seconds.
- A dedicated CloudNativePG cluster with two instances, a `-rw` service, and no transaction pooler. Session advisory locks require a direct connection.
- Network policies that allow ingress only from Traefik, the web namespace, and the admin namespace.

The web and admin overlays run two replicas each through Caddy. The admin service uses sticky sessions so a rolling update does not mix HTML from one build with hashed assets from another. Both are exposed through Traefik ingresses.

### Configuration and secrets

- Non-secret configuration is a generated ConfigMap. Changing it changes the hash and rolls the pods.
- Secrets are SOPS-encrypted in the overlay and decrypted by Flux with the `sops-age` key.
- The database URI comes from the CloudNativePG-generated `ysocial-db-app` secret.
- R2 credentials, the session key, provider secrets, and webhook secrets belong in the overlay secret, not in `config.env`.

### Promotion

Staging builds are tagged `main-<commit>-<timestamp>`. Production follows the highest `release-<unix timestamp>` tag. `fleet/bin/promote` reads the image digest staging currently runs, tags it for production, and lets Flux update the production overlay within its five minute scan interval.

```sh
fleet/bin/promote status
fleet/bin/promote api
fleet/bin/promote web admin
fleet/bin/promote api --dry-run
```

A rollback is a promotion of an older existing tag. The script refuses tags that are not `main-*`, refuses a clock behind the current production tag, and only allows the three ysocial applications.

The older `deploy.fish.txt` function documents the same idea for a kubectl-based setup. The script in `fleet/bin/promote` is the current implementation.

## Database backups

The production overlay runs a daily `pg_dump` at 03:15 into a NAS-backed PVC and keeps 14 days. A separate R2 backup component is configured under `fleet/components`. Backup alerts are in `fleet/monitoring/backup-alerts.yaml`.

A dump is only useful if restores are tested. Restore into a separate database and run the API's startup schema check against it.

## Ingress

The production setup is Cloudflare Tunnel to Traefik to the web namespace. Caddy then proxies API paths to the API namespace.

- TLS terminates at the ingress or tunnel.
- `TRUST_PROXY` and `CLIENT_IP_HEADER` must match the actual proxy chain. The production ConfigMap uses `CF-Connecting-IP` and only trusts it from private peers.
- Keep the API service private. Only Caddy and the admin proxy should reach it.
- WebSocket upgrades for `/api/dms/live` must not be buffered or timed out by an intermediate proxy.
- SSE responses for `/api/live` must not be compressed or buffered. The API sets `X-Accel-Buffering: no` and `Content-Encoding: identity`.

## Post-deploy checks

| Check | Expected |
| --- | --- |
| `GET /healthz` on web | `200 ok`, no API dependency |
| `GET /@handle` | App HTML |
| A hashed `/assets/*` file | File content, immutable cache header |
| `GET /auth/me` | API JSON |
| `GET /api/unknown` | API JSON 404, not app HTML |
| `GET /api/status` | `200` with component statuses |
| `GET /ready` on the API | `200`, or `503` while draining |
