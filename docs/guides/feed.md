# Feed

The feed is chronological. There is no ranking model in production. The API collects opt-in interaction events for a future personalized surface, but `for_you` is not served yet.

## Surfaces

| Surface | Content |
| --- | --- |
| `latest` | All visible top-level posts, plus replies that someone reposted. Newest activity first. |
| `following` | Posts and reposts from accounts the viewer follows, plus the viewer's own posts. |
| `thread` | A post and its replies. |
| `profile` | A profile's posts and reposts. |
| `topic` | Posts with a normalized topic. |
| `search` | Posts matching a query. |
| `saved` | The viewer's saved posts. |
| `for_you` | Reserved for the future personalized feed. Not served. |

## Ordering

A post appears once in the home feed, at its latest visible activity: its creation time, or the newest repost the viewer may see. A repost therefore lifts an older post back to the top. Replies only enter the home feed when reposted; they do not appear merely because they are new.

The following feed applies the same rule inside the viewer's follow graph. The graph includes the viewer and every account they follow.

Paging uses an opaque cursor built from `createdAt` and post ID. The API returns 20 posts per page and a `nextCursor`. The cursor is base64url-encoded JSON and is not meant to be constructed by clients.

## Visibility

The query filters:

- Posts with `hidden_at` set.
- Authors with `banned_at` set.
- Viewers blocked by the author, or authors blocked by the viewer.
- Reposts whose audience the viewer cannot see. A `friends` repost is visible only to the reposter and their mutual follows.
- Voice chat posts the viewer is not allowed to see.

Counts and viewer state are projected per viewer in the same query. The response includes `repostedBy` context for each post that entered the list through a repost, including the reposter, audience, and how many other visible accounts reposted it.

## Realtime inserts

New posts and changes are broadcast over the SSE stream at `GET /api/live`. The client inserts matching posts at the head and marks changed posts for refresh. The stream carries post IDs and minimal metadata; it does not carry the full feed.

Reconnecting clients use the cursor they already hold. `serverNow` in each feed response lets the client reconcile timestamps.

## Personalization groundwork

Feed tracking is opt-in. It is active only when `users.feed_personalize` is true and the user has made a choice (`feed_choice_at` is not null).

Recorded events include:

- Server-side: like, repost, save, reply, quote, follow.
- Client-side: impressions, dwell, detail dwell, voice play, link opens, and topic opens.

Client batches go to `POST /api/feed/events`. A batch is limited to 50 events and carries a session ID and a monotonic sequence number. `(session_id, seq)` is unique, so retries are idempotent. Client timestamps are trusted only within 24 hours. Events do not record the viewer's own posts.

When a user enables personalization, `backfillFeedEvents` seeds likes, reposts, saves, replies, quotes, and follows from the existing tables. Disabling personalization deletes the user's `feed_events` rows. `POST /api/feed/reset` clears them without changing the preference.

Retention deletes client events after 180 days and other feed events after 365 days.

The current "Why am I seeing this?" explanation is based on the surface and the follow or repost context, not on a learned score. Any future ranking model must document its inputs and weights before launch.

## Following feed position

The web client remembers the last seen post for the following feed. On return, it requests an anchor and restores the list around that post. This is client state; the API exposes `anchor` on `GET /api/feed/following` to resolve the position.
