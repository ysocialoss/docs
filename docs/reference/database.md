# Database

ysocial uses PostgreSQL 18 as its only persistent store. The schema is defined in `api/src/db/schema.ts` with Drizzle ORM, and migrations are generated SQL files in `api/drizzle`.

## Connection

The API creates one `pg.Pool` per process:

| Setting | Source | Default |
| --- | --- | --- |
| Connection string | `DATABASE_URL` | Required |
| Pool size | `DATABASE_POOL_MAX` | 10 |
| Connection timeout | fixed | 5 seconds |
| Idle timeout | fixed | 30 seconds |
| Statement timeout | `DATABASE_STATEMENT_TIMEOUT_MS` | 30 seconds |

Because each replica holds its own pool, keep `replicas * DATABASE_POOL_MAX` below PostgreSQL `max_connections` and leave room for migrations and backups. The reference CNPG cluster sets `max_connections=100` for two API replicas.

The deployment connects to the read-write service directly, not through a transaction pooler. Migrations and the retention sweep take session-level advisory locks, which a transaction pooler would break.

## Migrations

There are two entry points:

```sh
cd api
pnpm db:migrate       # Drizzle Kit, for local development
pnpm db:migrate:run   # node src/db/migrate.ts, used by containers
```

`src/db/migrate.ts` takes the session advisory lock `7001000`, runs Drizzle's migrator against `api/drizzle`, and releases the lock. Concurrent attempts wait instead of racing. The container `migrate` target and the Kubernetes init container both use this script. Drizzle Kit does not take the lock, so do not run it against a database that several replicas are migrating.

The API does not migrate on startup. It runs a schema check that confirms the expected tables, columns, and indexes exist. If the check fails, the process logs `Database schema is missing` and exits before accepting traffic. Run migrations as a separate step, or use the container's `migrate` target.

Never edit an applied migration. Add a new one. Drizzle Kit generates files, but the repository keeps them as plain SQL so they can be reviewed.

## Schema groups

| Group | Tables |
| --- | --- |
| Identity | `users`, `user_handles`, `auth_identities`, `auth_sessions`, `oauth_transactions`, `cns_webhook_events`, `deleted_accounts` |
| Access | `invites`, `user_blocks`, `rate_limits` |
| Posts | `posts`, `post_images`, `post_image_flags`, `post_edits`, `post_likes`, `post_saves`, `post_reposts`, `post_topics`, `post_mentions`, `post_drafts`, `poll_votes` |
| Social graph | `user_follows`, `profile_pins`, `notifications` |
| Direct messages | `dm_devices`, `dm_conversations`, `dm_members`, `dm_messages`, `dm_receipts`, `dm_reactions`, `dm_poll_votes`, `dm_attachments` |
| Voice | `voice_chats`, `voice_chat_invitees`, `voice_chat_kick_votes`, `voice_jobs` |
| Media | `avatar_history`, `media_deletions` |
| Moderation | `reports`, `moderation_activity`, `moderation_decisions`, `moderation_appeals`, `csam_incidents` |
| Operations | `feed_events`, `push_subscriptions`, `push_deliveries`, `github_contribution_jobs`, `github_connections`, `connections`, `user_domains` |
| Content extras | `paints`, `user_paints`, `releases`, `changelog_entries`, `advent_doors`, `advent_rewards`, `contact_messages` |

## Enums

| Enum | Values |
| --- | --- |
| `user_role` | `admin`, `moderator`, `user` |
| `notification_kind` | `like`, `repost`, `reply`, `follow`, `mention`, `quote`, `dm_invite`, `dm_message`, `friends_repost`, `friend`, `voice_chat_invite` |
| `dm_invite_status` | `pending`, `accepted`, `declined` |
| `dm_conversation_kind` | `direct`, `group` |
| `dm_member_role` | `owner`, `admin`, `member` |
| `dm_member_status` | `pending`, `accepted` |
| `dm_message_kind` | `user`, `system` |
| `report_target_type` | `post`, `user`, `message` |
| `report_status` | `open`, `resolved`, `dismissed` |
| `changelog_category` | `new`, `improved`, `fixed`, `removed`, `technical` |

## Constraints worth knowing

- `posts.parent_id` cascades from the parent post. Deleting a top-level post deletes its replies.
- `posts.quoted_post_id` is `ON DELETE SET NULL`. `is_quote` distinguishes a lost quote from a post that never quoted anything.
- `posts_content_check` enforces at most 2000 characters and requires visible content unless the post carries a GIF, poll, voice, or image.
- `users.handle` is unique. `user_handles` keeps a separate handle registry for renames and lookups.
- DM tables reference users and conversations with cascading deletes, but the server stores only ciphertext.
- `feed_events` has a unique `(session_id, seq)` constraint so client batches are idempotent.
- `rate_limits` is keyed by scope and bucket, and rows expire after one day.

## Indexes

The hot paths have dedicated indexes:

| Index | Serves |
| --- | --- |
| `posts_feed_idx` | Latest feed ordering by `created_at desc, id desc` |
| `posts_author_idx` | Profile and following queries by author |
| `posts_parent_idx` | Thread replies |
| `posts_content_search_idx` | Full-text search with a GIN index on `to_tsvector('simple', content)` |
| `moderation_activity_*` | Activity log filters by time, action, actor, and target |

When adding a query with a new filter or ordering, check the plan with `EXPLAIN (ANALYZE, BUFFERS)` before shipping.

## Locks

| Lock | ID | Holder |
| --- | --- | --- |
| Migration | `7001000` | `src/db/migrate.ts` |
| Retention sweep | `7001070` | `src/retention.ts` |

Both are session-level advisory locks. They serialize work across replicas without a separate scheduler. A crashed holder releases the lock when its connection closes.

## Backup and restore

The production overlay runs a daily `pg_dump` at 03:15 into a NAS-backed volume and keeps 14 days. A separate R2 component stores offsite backups. CloudNativePG can also take base backups.

A backup is only verified when it has been restored. Restore into a separate database, point a staging API at it, and confirm the startup schema check passes before relying on the backup.

## Useful queries

Check table sizes:

```sql
SELECT relname, pg_size_pretty(pg_total_relation_size(c.oid)) AS total
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY pg_total_relation_size(c.oid) DESC
LIMIT 20;
```

Check connection usage:

```sql
SELECT state, count(*) FROM pg_stat_activity GROUP BY state;
```

Find the slowest statements when `pg_stat_statements` is enabled:

```sql
SELECT calls, round(mean_exec_time::numeric, 2) AS mean_ms, query
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
```

Promote a user to staff:

```sql
UPDATE users
SET role = 'admin', approved_at = COALESCE(approved_at, now())
WHERE handle = 'your_handle';
```
