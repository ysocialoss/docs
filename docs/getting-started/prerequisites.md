# Prerequisites

Run the API and web client on Node 24. The Docker images use `node:24-bookworm-slim`, and the API relies on Node's built-in TypeScript type stripping.

| Tool | Version | Used by |
| --- | --- | --- |
| Node.js | 24.x | `api`, `web`, `web-admin` |
| pnpm | 12.16.1 | `api` (pinned), `web`, `web-admin` |
| PostgreSQL | 18 | `api` |
| Docker | Current | Local PostgreSQL, LiveKit, container builds, workers |
| Python | 3.10 or newer | `nsfwcheck`, `transcription` (the `nsfwcheck` image uses 3.12) |
| JDK | 17 or newer | `android`, `shared` |
| Android SDK | API 37, min SDK 23 | `android` |
| NVIDIA driver and container toolkit | Current supported branch | `transcription` only |

The Android and shared projects use Gradle 9 and Kotlin 2.4 through their wrappers. Do not install Gradle separately.

## pnpm

Corepack can install the pinned version:

```sh
corepack enable
corepack prepare pnpm@12.16.1 --activate
```

The API declares `pnpm@12.16.1` in `package.json`. The web and admin projects do not pin a version but are built with the same major version.

## PostgreSQL

The root `docker-compose.yml` starts PostgreSQL 18 on `127.0.0.1:5432` with the credentials used by `api/env.sample`:

```sh
docker compose up -d postgres
```

Any PostgreSQL 18 instance works. The API needs an empty database, a role that can create schemas and tables, and the ability to run migrations. The API test suite additionally needs a role that can create and drop temporary databases.

## Optional services

None of these are required to read the code or start the API:

| Service | Why you might run it locally |
| --- | --- |
| LiveKit | Voice chats. The compose file includes a development configuration. |
| `nsfwcheck` | Image uploads. Avatar, banner, and post image endpoints return `503` without a reachable scanner. Requires an OpenAI API key. |
| LibreTranslate | Post translation. |
| `transcription` | Voice transcription. Requires an NVIDIA GPU for production settings. |

## Ports

| Port | Process |
| --- | --- |
| 3000 | Web development server |
| 3012 | Web test server started by Playwright |
| 3100 | API |
| 3200 | Admin development server |
| 5432 | PostgreSQL |
| 7880 | LiveKit HTTP and WebSocket |
| 7881 | LiveKit TCP media |
| 7882 | LiveKit UDP media |
| 8000 | `nsfwcheck` |
| 8010 | `transcription` outside Docker |
