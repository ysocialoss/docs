# What is ysocial

ysocial is a social network and the software needed to run one. It supports public posts and replies, quote posts, reposts with an audience, topics, follows, profiles, notifications, direct messages, live voice chats, and a staff dashboard for moderation.

The project is self-hosted. The API, web client, database, media storage, and optional workers can all run on infrastructure you control. The production reference deployment runs the API in Kubernetes, stores media in a private Cloudflare R2 bucket in the EU, and sends media to an external moderation model.

## Features

### Posts and discovery

- Short text posts with images, GIFs, polls, voice recordings, and link previews.
- Replies, quote posts, reposts, likes, saves, and edit history.
- Public topics and a topic page for each normalized topic name.
- Chronological home and following feeds, with optional tracking groundwork for a future personalized feed. See [Feed](../guides/feed.md).
- Search across posts and profiles.
- Profile pages with custom handles, avatars, banners, pinned posts, badges, name paints, and optional connected accounts.

### Accounts and access

- OpenID Connect sign-in through a CNS-compatible identity provider.
- Onboarding with handle selection and terms acceptance.
- A waitlist with staff approval, plus invite links that skip the waitlist.
- Roles: `user`, `moderator`, and `admin`.
- Bans that make an account read-only and hide its posts, without deleting the account.

### Direct messages

- One-to-one and group conversations.
- End-to-end encrypted message bodies and attachments. The server stores ciphertext and per-device key envelopes and cannot read message content.
- Per-device keys, device approval, revocation, recovery, read receipts, reactions, polls, typing indicators, and attachments.
- See [Direct messages](../guides/direct-messages.md).

### Voice and media

- Live voice chats through a self-hosted LiveKit SFU.
- Voice recordings on posts, with server-side normalization and optional transcription.
- Image processing to AVIF, blurhash placeholders, and private object storage.
- Image screening through `nsfwcheck`, with staff review of rejected uploads.
- Optional PhotoDNA hash matching for known child sexual abuse material.

### Moderation and operations

- User reports, moderation decisions, appeals, and an activity log.
- Staff dashboard with waitlist, users, content review, rejected images, reports, and service health.
- Health endpoints for liveness, readiness, and dependency status.
- Prometheus, Grafana, Loki, and Alertmanager configuration in `fleet/monitoring`.

## Design constraints

These constraints explain many implementation choices:

- **PostgreSQL is the only stateful service the API needs.** Rate limits, background job leases, sessions, and live event fan-out all use it. There is no Redis dependency.
- **Media is private by default.** Objects live in R2 and are served through the API, not from a public bucket.
- **Direct messages are encrypted on the client.** The server has metadata but not message content.
- **Clients are separate repositories.** The API, web, admin, Android, and shared modules have independent builds and release cycles.
- **Optional integrations fail closed.** If transcription, voice chats, GIF search, translation, or push is not configured, the related feature is disabled rather than half-working.
