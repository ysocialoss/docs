# ysocial documentation

> *The source of [docs.ysocial.cc](https://docs.ysocial.cc), the technical documentation for the ysocial platform.*

This repository holds the documentation site for ysocial, built with [VitePress](https://vitepress.dev). It is written for developers who run, extend or operate ysocial.

## Highlights

- How the platform fits together: API, web and Android clients, workers and deployment
- Step-by-step local development setup
- Guides for authentication, the feed, direct messages, media and realtime
- Reference pages for the API, error codes, environment variables and the database
- Built-in full-text search, and a build that fails on broken internal links

## Overview

| Section | Pages |
| --- | --- |
| Introduction | Overview, what ysocial is, architecture, repository layout, glossary |
| Getting started | Prerequisites, local development, configuration, tests and checks |
| Guides | Authentication, feed, direct messages, media, realtime |
| Operations | Deployment, observability |
| Reference | API, [error codes](./docs/reference/error-codes.md), environment variables, database |

| Path | Contents |
| --- | --- |
| [`docs/`](./docs) | Markdown pages |
| [`docs/.vitepress/config.mts`](./docs/.vitepress/config.mts) | Site configuration, top navigation and sidebar |
| [`docs/public/`](./docs/public) | Files copied as they are, such as `CNAME` |

A new page needs an entry in the sidebar in `config.mts` to show up in the menu.

## Usage

Preview the site with live reload:

```sh
pnpm docs:dev
```

Then open [http://localhost:5173](http://localhost:5173).

Build the static site into `docs/.vitepress/dist` and preview the build:

```sh
pnpm docs:build
pnpm docs:preview
```

## Deployment

Every push to `main` deploys the site. The [`deploy`](./.github/workflows/deploy.yml) workflow builds it and force-pushes the output to the `gh-pages` branch, and GitHub Pages serves that branch at [docs.ysocial.cc](https://docs.ysocial.cc). `CNAME` comes from `docs/public`. To redeploy without a change, run the workflow by hand under **Actions**.

The site uses clean URLs (`/reference/error-codes`, not `.html`), which GitHub Pages supports.

## Installation

Requires Node 18 or later and pnpm.

```sh
git clone https://git.ysocial.cc/docs
cd docs
pnpm install
```

## Contributing

Open an issue or a pull request. Run `pnpm docs:build` before you push; it fails on broken internal links. When code changes behaviour that a page describes, update the page in the same change set. In particular, when the API gets a new error string, add it to `TraceCodes.kt` in `shared` and to [`docs/reference/error-codes.md`](./docs/reference/error-codes.md).
