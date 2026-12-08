# Repository layout

The root directory is a workspace of separate repositories checked out side by side. Each application has its own Git history, build, and release process. There is no root package workspace that installs all dependencies at once.

```text
ysocial/
|-- api/              HTTP API, database schema, migrations
|-- web/              main web client
|-- web-admin/        staff dashboard
|-- android/          Android client
|-- shared/           Kotlin Multiplatform client core
|-- nsfwcheck/        image moderation worker
|-- transcription/    GPU transcription worker
|-- videoworker/      reserved, no implementation
|-- fleet/            Kubernetes and Flux deployment configuration
|-- docs/             this documentation site
|-- docker-compose.yml
|-- livekit.yaml
|-- CONTRIBUTING.md
|-- deploy.fish.txt
```

## Application directories

| Path | Stack | Notes |
| --- | --- | --- |
| `api` | TypeScript, Express 5, Drizzle, PostgreSQL | Runs directly on Node with TypeScript type stripping. No build step for runtime code. |
| `web` | React 19, Vite, Tailwind CSS 4, React Router | Main client. Uses `@base-ui/react`, Radix primitives, and shadcn-derived components. |
| `web-admin` | React 19, Vite, Blueprint | Staff-only dashboard. Proxies the same API routes. |
| `android` | Kotlin, Jetpack Compose | Consumes the shared Kotlin module. |
| `shared` | Kotlin Multiplatform | API calls, contracts, and authentication for Android, iOS, and web. No UI. |
| `nsfwcheck` | Python, FastAPI, Pillow, OpenAI | Thin worker around OpenAI moderation. |
| `transcription` | Python, FastAPI, faster-whisper, CTranslate2 | GPU service. Its README documents the pinned CUDA and driver stack. |
| `fleet` | Kustomize, Flux, SOPS | Deployment overlays for staging and production. Also contains unrelated applications; only the `ysocial-*` apps and shared infrastructure apply here. |
| `docs` | VitePress | This site. Content is in `docs/docs`; configuration is `docs/docs/.vitepress/config.mts`. |

## API layout

```text
api/
|-- src/
|   |-- app.ts              process entry point and middleware order
|   |-- config.ts           environment validation
|   |-- auth/               OIDC, sessions, request guards
|   |-- db/                 connection, schema, migration runner
|   |-- storage/            R2, image, audio, voice, media lifecycle
|   |-- ranking/            feed event ingestion and backfill
|   |-- og/                 Open Graph image rendering
|   `-- <feature>.ts        route modules such as posts, feed, dms
|-- drizzle/                generated SQL migrations
|-- tests/                  node:test suites
|-- scripts/                one-off storage and maintenance scripts
|-- env.sample              environment template
`-- Dockerfile              runtime and migrate targets
```

Route modules export an Express router. `app.ts` decides the mount path, body limit, and middleware order.

## Web layout

```text
web/src/
|-- App.tsx                 router and application shell
|-- routes.ts               lazy route definitions
|-- features/               feed, dms, profile, auth, settings, media views
|-- components/             layout and UI primitives
|-- lib/                    API client, crypto, playback, utilities
|-- hooks/                  shared React hooks
`-- assets/                 badges, icons, fonts
```

The web client keeps a single browser router and lazy-loads route modules. Feature directories own their state, network calls, and components.

## Documentation

```text
docs/
|-- package.json            VitePress and the docs:* scripts
`-- docs/                   Markdown sources
    |-- .vitepress/
    |   `-- config.mts      site configuration and sidebar
    |-- public/             files copied as-is, such as CNAME
    |-- index.md
    |-- introduction/
    |-- getting-started/
    |-- guides/
    |-- operations/
    `-- reference/
```

Build and preview from `docs`:

```sh
pnpm install
pnpm docs:dev
pnpm docs:build
```

The build output goes to `docs/docs/.vitepress/dist`, which is generated and not part of the source.
