# Realtime

ysocial uses server-sent events for feed and account updates and a WebSocket for direct messages. Both are served by the API and distributed through PostgreSQL `LISTEN` and `NOTIFY`.

## Feed stream

`GET /api/live` returns `text/event-stream`.

| Property | Behavior |
| --- | --- |
| Initial retry | `retry: 3000` |
| Heartbeat | Comment frame every 20 seconds |
| Cache | `no-cache, no-transform` |
| Buffering | Disabled for common proxies |
| Backpressure | A stream that buffers more than 64 KiB is destroyed |
| Limit | `LIVE_MAX_STREAMS` per process. Returns `503 live_unavailable` with `Retry-After: 5`. |

Event types:

| Event | Data | Meaning |
| --- | --- | --- |
| `post` | `{ id, parentId, authorId, topics, reposted? }` | A new visible post should be inserted. |
| `change` | `{ ids }` | Posts changed and should be revalidated. At most 100 IDs. |
| `resync` | `{}` | Reconnect happened after an earlier connection. Clients should reload the head of the feed. |
| `account` | `{}` | The viewer's account changed. |
| `waitlist` | `{}` | The waitlist changed, for admin views. |
| `approval` | `{}` | The viewer was approved. |

`GET /auth/approval/live` uses the same transport and requires a session. It emits only approval events for that account.

The server opens one PostgreSQL connection per API replica for notifications. If the connection drops, it reconnects with exponential backoff capped at ten seconds. During the gap, clients receive `resync` when the connection is restored.

The feed stream is viewer-aware: signed-in users receive events filtered for their account, and anonymous users receive the public feed events.

## DM WebSocket

`GET /api/dms/live` upgrades to a WebSocket.

Requirements:

- Browsers: `Origin` must equal `APP_ORIGIN`, and the `session` cookie must belong to an approved, unbanned account.
- Native apps: `Authorization: Bearer <token>` (see [Native app sign-in](authentication.md#native-app-sign-in)) instead, with no `Origin` needed. The cookie is ignored when the header is present.
- The process must be listening and below `LIVE_MAX_STREAMS`.
- The account must hold fewer than 12 connections.

The server sends `{"type":"ready"}` after the upgrade. Client frames are limited to 1 KiB. The only accepted frame is a typing update:

```json
{"type":"typing","id":"<conversation-uuid>"}
```

Typing frames are rate-limited to one every two seconds per connection. Invalid frames close the socket with code `1008`.

Server messages are JSON events for new messages, conversation changes, receipts, reactions, and device changes. Session validity is rechecked every five minutes. Banned or removed accounts are disconnected through the `live_account` channel.

## PostgreSQL channels

| Channel | Published when | Consumed by |
| --- | --- | --- |
| `live_posts` | A post is created | Feed streams |
| `live_changes` | Posts are edited, hidden, or removed | Feed streams |
| `live_waitlist` | Waitlist state changes | Admin and approval streams |
| `live_account` | An account changes or is removed | Approval streams and DM sockets |
| `live_dm` | A DM event occurs | DM sockets |

Notifications are sent inside the same transaction as the database change. A rolled-back transaction sends nothing.

## Client behavior

- The web client maintains one feed stream per tab and reconnects after errors.
- Feed inserts are applied optimistically at the head; changed posts are marked and refetched.
- The DM socket reconnects with the same session cookie or bearer token. Missed messages are fetched through the conversation history API, not replayed over the socket.
- Mobile clients should treat both transports as best-effort and reconcile from the REST API on resume.

## LiveKit

Voice chat media does not pass through the API. The browser connects directly to the LiveKit SFU using a token issued by the API. LiveKit calls `/webhooks/livekit` for room events. The API uses those events and a periodic sweeper to keep participant counts, empty rooms, hidden posts, and banned accounts in sync.
