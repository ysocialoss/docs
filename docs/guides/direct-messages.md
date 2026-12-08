# Direct messages

Direct messages are end-to-end encrypted in the client. The API stores ciphertext, per-device key envelopes, and metadata. It never receives plaintext message bodies or attachment contents.

The format has an explicit version and transcript strings. There is no ratchet: a device's long-term RSA key unwraps every envelope addressed to it, so compromising that key exposes the messages it can still fetch.

## Cryptography

| Layer | Algorithm |
| --- | --- |
| Message body | AES-GCM, 256-bit key, 12-byte IV, additional authenticated data bound to the conversation and message IDs |
| Key distribution | RSA-OAEP with SHA-256, RSA-2048 per device |
| Authentication | ECDSA P-256 with SHA-256, per device |
| Device identity | The public encryption and signing keys are stored in `dm_devices` and bound by a signed proof |

For each message, the sender generates a symmetric key, encrypts the body once, and wraps that key separately for every recipient device. Each wrapped key is an envelope. The server verifies that the envelope set matches the current device roster and rejects the message with `dm_device_roster_changed` otherwise.

Message signatures cover the conversation ID, sender ID, sending device, IV, and ciphertext. A device can decrypt only messages addressed to it. A recipient without an envelope cannot read the message even if it has database access.

## Devices

| Limit | Value |
| --- | --- |
| Devices per account | 8 active, plus recovery devices |
| Directory entries | 128 |
| Pending device lifetime | 15 minutes |
| Device label | 1 to 60 characters |
| Group members | 10 |
| Attachment size | 25 MiB |

The first device registered for an account and DM generation becomes the root device. It is created with a signed proof over the account ID, device ID, and public keys. The API validates the RSA key size and exponent, the P-256 curve, and the proof signature.

Additional devices start pending. An existing active device approves them by signing the new device's keys. A new device can also be restored from an exported recovery file, which carries the key material and is imported locally. Revocation is signed by an active device and takes effect immediately.

`users.dm_generation` is bumped when the DM identity is reset. Devices from an older generation stop being accepted, which prevents a stale device from rejoining after a reset.

## Device-authenticated requests

Operations scoped to a device send:

- `x-dm-time`: Unix milliseconds.
- `x-dm-signature`: ECDSA signature over a transcript containing the method, path, request binding, timestamp, user ID, and device ID.

The timestamp must be within five minutes. The API recomputes the transcript and verifies the signature against the device's signing key. The binding field is used where a request body must be covered, such as envelope batches.

## Conversations

- **Direct**: two accounts. A pending conversation allows at most three messages from the initiator until the recipient accepts.
- **Group**: up to 10 members with `owner`, `admin`, and `member` roles. Invitees must accept before posting.
- Both participants must be approved, not banned, and must not have opted out of DMs. Direct chats also respect blocks in both directions.
- Group membership, message ordering, receipts, reactions, polls, and typing indicators are stored as metadata.
- Read receipts can be disabled per account.
- Message text is limited to 4000 bytes before encryption.

## Realtime

`GET /api/dms/live` upgrades to a WebSocket.

- The session cookie authenticates the connection.
- The `Origin` header must equal `APP_ORIGIN`.
- The server sends `{"type":"ready"}` after the upgrade.
- Clients may send typing frames only, rate-limited to one every two seconds.
- Each account may hold 12 connections. The process caps total streams with `LIVE_MAX_STREAMS`.
- Session validity is rechecked every five minutes. Heartbeats run every 20 seconds.

Message and conversation changes are published through PostgreSQL notifications, so a client can connect to any API replica.

## Attachments

Attachments are encrypted client-side before upload. The API accepts raw bytes at `POST /api/dms/conversations/:id/attachments`, stores them in R2 under an opaque key, and returns an attachment ID. The encrypted message references that ID. Download goes through the API after membership and device checks.

Attachment size is capped at 25 MiB. The client encrypts the file with its own key and includes that key in the encrypted message body, not in the attachment request.

## What the server can see

The server sees:

- Conversation membership and roles.
- Message sender, sending device, timestamps, sequence numbers, and sizes.
- Envelope count and the recipient device IDs.
- Attachment size and object key.
- Reactions, polls, receipts, and typing events.

The server does not see message text, attachment plaintext, or the symmetric message keys. It also cannot recover a deleted message or decrypt a conversation for moderation. Reports about DMs rely on user-supplied evidence, not server-side content access.
