# Overview

ysocial is a self-hosted social network. The tree contains the service that runs it, the web and Android clients, the moderation and media workers, and the deployment configuration used in production.

This documentation describes the system as implemented in this repository. It is written for developers who will run, extend, or operate it.

## Components

| Directory | Runtime | Purpose |
| --- | --- | --- |
| `api` | Node 24, TypeScript, Express 5, PostgreSQL | HTTP API, authentication, feed, posts, direct messages, moderation, background jobs |
| `web` | React 19, Vite 8, TypeScript | Main web client, served as a single-page application by Caddy |
| `web-admin` | React 19, Vite 8, TypeScript | Staff dashboard for waitlist, content review, reports, users, and system status |
| `android` | Kotlin, Jetpack Compose | Android client |
| `shared` | Kotlin Multiplatform | Shared API contracts, API calls, and authentication for Android, iOS, and web |
| `nsfwcheck` | Python, FastAPI | Image screening worker backed by OpenAI moderation |
| `transcription` | Python, FastAPI, faster-whisper | Standalone GPU transcription service |
| `fleet` | Kubernetes, Flux, Kustomize, SOPS | Reference deployment for the API, web, admin, database, ingress, and monitoring |

`videoworker` is reserved for video processing and currently contains no implementation.

## Start here

- [What is ysocial](introduction/what-is-ysocial.md) describes the product and its main features.
- [Architecture](introduction/architecture.md) describes processes, data flow, and external dependencies.
- [Local development](getting-started/local-development.md) gets the API and web client running.
- [Deployment](operations/deployment.md) covers containers and the Kubernetes reference deployment.

## Source of truth

The code is authoritative. This documentation describes behavior that is visible in the source and in the service READMEs. When code and documentation disagree, check `api/src`, `web/src`, and the relevant service directory before changing either.
