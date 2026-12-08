# Glossary

| Term | Meaning |
| --- | --- |
| **API** | The Express service in `api`. All clients call it; it is the only writer to PostgreSQL and R2. |
| **CNS** | The OpenID Connect identity provider used for sign-in. The API reads its discovery document and verifies ID tokens against its JWKS. |
| **Handle** | The unique lowercase profile identifier, 3 to 32 characters from `a-z`, `0-9`, and `_`. |
| **Post** | A top-level message or a reply. A reply has `parent_id`; a top-level post does not. |
| **Quote** | A post that embeds another post by `quoted_post_id`. |
| **Repost** | A share of an existing post. The repost itself is not a second post row; it is an entry in `post_reposts`. |
| **Friends audience** | A repost or voice chat audience limited to mutual follows. A public audience is visible to everyone. |
| **Topic** | A normalized public label attached to a post. Topics have their own page and search surface. |
| **Feed surface** | The context a post was shown in: `latest`, `following`, `for_you`, `thread`, `profile`, `topic`, `search`, `saved`, or `other`. Used for tracking. |
| **Waitlist** | Accounts that completed onboarding but have not been approved by staff. They can read but not write. |
| **Approval** | The staff action that moves a waitlisted account to normal access. Invite links bypass the waitlist. |
| **Invite** | A single-use or limited code that lets a new account skip the waitlist. Each member has an allowance controlled by `INVITES_PER_USER`. |
| **Role** | One of `user`, `moderator`, or `admin`. Admin routes require a staff role. |
| **Device** | A client installation that holds DM key material. Each device has an RSA-2048 encryption key and a P-256 signing key. |
| **Root device** | The first approved device for an account and DM generation. It can approve or revoke other devices. |
| **Envelope** | A per-recipient-device copy of the symmetric message key, encrypted with that device's RSA public key. |
| **Paint** | A visual style applied to a display name. Users can disable paints or paint animations. |
| **Badge** | A profile decoration stored as structured data on the user and rendered by the clients. |
| **SFU** | Selective forwarding unit. LiveKit is the SFU used for voice chats. |
| **OG card** | The Open Graph image rendered by the API for link previews of posts and profiles. |
| **Fleet** | The Git repository containing the Kubernetes manifests, Flux configuration, and monitoring stack used for deployment. |
