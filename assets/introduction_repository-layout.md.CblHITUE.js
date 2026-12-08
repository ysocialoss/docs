import{_ as a,o as n,c as e,a2 as t}from"./chunks/framework.CyLrWtQI.js";const u=JSON.parse('{"title":"Repository layout","description":"","frontmatter":{},"headers":[],"relativePath":"introduction/repository-layout.md","filePath":"introduction/repository-layout.md","lastUpdated":1796723171000}'),i={name:"introduction/repository-layout.md"};function p(o,s,d,l,c,r){return n(),e("div",null,[...s[0]||(s[0]=[t(`<h1 id="repository-layout" tabindex="-1">Repository layout <a class="header-anchor" href="#repository-layout" aria-label="Permalink to &quot;Repository layout&quot;">​</a></h1><p>The root directory is a workspace of separate repositories checked out side by side. Each application has its own Git history, build, and release process. There is no root package workspace that installs all dependencies at once.</p><div class="language-text vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">text</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>ysocial/</span></span>
<span class="line"><span>|-- api/              HTTP API, database schema, migrations</span></span>
<span class="line"><span>|-- web/              main web client</span></span>
<span class="line"><span>|-- web-admin/        staff dashboard</span></span>
<span class="line"><span>|-- android/          Android client</span></span>
<span class="line"><span>|-- shared/           Kotlin Multiplatform client core</span></span>
<span class="line"><span>|-- nsfwcheck/        image moderation worker</span></span>
<span class="line"><span>|-- transcription/    GPU transcription worker</span></span>
<span class="line"><span>|-- videoworker/      reserved, no implementation</span></span>
<span class="line"><span>|-- fleet/            Kubernetes and Flux deployment configuration</span></span>
<span class="line"><span>|-- docs/             this documentation site</span></span>
<span class="line"><span>|-- docker-compose.yml</span></span>
<span class="line"><span>|-- livekit.yaml</span></span>
<span class="line"><span>|-- CONTRIBUTING.md</span></span>
<span class="line"><span>|-- deploy.fish.txt</span></span></code></pre></div><h2 id="application-directories" tabindex="-1">Application directories <a class="header-anchor" href="#application-directories" aria-label="Permalink to &quot;Application directories&quot;">​</a></h2><table tabindex="0"><thead><tr><th>Path</th><th>Stack</th><th>Notes</th></tr></thead><tbody><tr><td><code>api</code></td><td>TypeScript, Express 5, Drizzle, PostgreSQL</td><td>Runs directly on Node with TypeScript type stripping. No build step for runtime code.</td></tr><tr><td><code>web</code></td><td>React 19, Vite, Tailwind CSS 4, React Router</td><td>Main client. Uses <code>@base-ui/react</code>, Radix primitives, and shadcn-derived components.</td></tr><tr><td><code>web-admin</code></td><td>React 19, Vite, Blueprint</td><td>Staff-only dashboard. Proxies the same API routes.</td></tr><tr><td><code>android</code></td><td>Kotlin, Jetpack Compose</td><td>Consumes the shared Kotlin module.</td></tr><tr><td><code>shared</code></td><td>Kotlin Multiplatform</td><td>API calls, contracts, and authentication for Android, iOS, and web. No UI.</td></tr><tr><td><code>nsfwcheck</code></td><td>Python, FastAPI, Pillow, OpenAI</td><td>Thin worker around OpenAI moderation.</td></tr><tr><td><code>transcription</code></td><td>Python, FastAPI, faster-whisper, CTranslate2</td><td>GPU service. Its README documents the pinned CUDA and driver stack.</td></tr><tr><td><code>fleet</code></td><td>Kustomize, Flux, SOPS</td><td>Deployment overlays for staging and production. Also contains unrelated applications; only the <code>ysocial-*</code> apps and shared infrastructure apply here.</td></tr><tr><td><code>docs</code></td><td>VitePress</td><td>This site. Content is in <code>docs/docs</code>; configuration is <code>docs/docs/.vitepress/config.mts</code>.</td></tr></tbody></table><h2 id="api-layout" tabindex="-1">API layout <a class="header-anchor" href="#api-layout" aria-label="Permalink to &quot;API layout&quot;">​</a></h2><div class="language-text vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">text</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>api/</span></span>
<span class="line"><span>|-- src/</span></span>
<span class="line"><span>|   |-- app.ts              process entry point and middleware order</span></span>
<span class="line"><span>|   |-- config.ts           environment validation</span></span>
<span class="line"><span>|   |-- auth/               OIDC, sessions, request guards</span></span>
<span class="line"><span>|   |-- db/                 connection, schema, migration runner</span></span>
<span class="line"><span>|   |-- storage/            R2, image, audio, voice, media lifecycle</span></span>
<span class="line"><span>|   |-- ranking/            feed event ingestion and backfill</span></span>
<span class="line"><span>|   |-- og/                 Open Graph image rendering</span></span>
<span class="line"><span>|   \`-- &lt;feature&gt;.ts        route modules such as posts, feed, dms</span></span>
<span class="line"><span>|-- drizzle/                generated SQL migrations</span></span>
<span class="line"><span>|-- tests/                  node:test suites</span></span>
<span class="line"><span>|-- scripts/                one-off storage and maintenance scripts</span></span>
<span class="line"><span>|-- env.sample              environment template</span></span>
<span class="line"><span>\`-- Dockerfile              runtime and migrate targets</span></span></code></pre></div><p>Route modules export an Express router. <code>app.ts</code> decides the mount path, body limit, and middleware order.</p><h2 id="web-layout" tabindex="-1">Web layout <a class="header-anchor" href="#web-layout" aria-label="Permalink to &quot;Web layout&quot;">​</a></h2><div class="language-text vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">text</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>web/src/</span></span>
<span class="line"><span>|-- App.tsx                 router and application shell</span></span>
<span class="line"><span>|-- routes.ts               lazy route definitions</span></span>
<span class="line"><span>|-- features/               feed, dms, profile, auth, settings, media views</span></span>
<span class="line"><span>|-- components/             layout and UI primitives</span></span>
<span class="line"><span>|-- lib/                    API client, crypto, playback, utilities</span></span>
<span class="line"><span>|-- hooks/                  shared React hooks</span></span>
<span class="line"><span>\`-- assets/                 badges, icons, fonts</span></span></code></pre></div><p>The web client keeps a single browser router and lazy-loads route modules. Feature directories own their state, network calls, and components.</p><h2 id="documentation" tabindex="-1">Documentation <a class="header-anchor" href="#documentation" aria-label="Permalink to &quot;Documentation&quot;">​</a></h2><div class="language-text vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">text</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>docs/</span></span>
<span class="line"><span>|-- package.json            VitePress and the docs:* scripts</span></span>
<span class="line"><span>\`-- docs/                   Markdown sources</span></span>
<span class="line"><span>    |-- .vitepress/</span></span>
<span class="line"><span>    |   \`-- config.mts      site configuration and sidebar</span></span>
<span class="line"><span>    |-- public/             files copied as-is, such as CNAME</span></span>
<span class="line"><span>    |-- index.md</span></span>
<span class="line"><span>    |-- introduction/</span></span>
<span class="line"><span>    |-- getting-started/</span></span>
<span class="line"><span>    |-- guides/</span></span>
<span class="line"><span>    |-- operations/</span></span>
<span class="line"><span>    \`-- reference/</span></span></code></pre></div><p>Build and preview from <code>docs</code>:</p><div class="language-sh vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">sh</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span style="--shiki-light:#6F42C1;--shiki-dark:#B392F0;">pnpm</span><span style="--shiki-light:#032F62;--shiki-dark:#9ECBFF;"> install</span></span>
<span class="line"><span style="--shiki-light:#6F42C1;--shiki-dark:#B392F0;">pnpm</span><span style="--shiki-light:#032F62;--shiki-dark:#9ECBFF;"> docs:dev</span></span>
<span class="line"><span style="--shiki-light:#6F42C1;--shiki-dark:#B392F0;">pnpm</span><span style="--shiki-light:#032F62;--shiki-dark:#9ECBFF;"> docs:build</span></span></code></pre></div><p>The build output goes to <code>docs/docs/.vitepress/dist</code>, which is generated and not part of the source.</p>`,16)])])}const m=a(i,[["render",p]]);export{u as __pageData,m as default};
