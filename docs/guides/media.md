# Media

Media is stored in a private R2 bucket and served through the API. Uploads are staged first, screened, and claimed by the owning database transaction. A failed or abandoned upload is removed by the media cleanup loop.

## Limits

| Media | Upload limit | Processing |
| --- | --- | --- |
| Avatar | 2 MiB, PNG only | Cropped to 512 by 512, encoded as AVIF |
| Banner | 10 MiB, PNG, JPEG, WebP, GIF, or AVIF | Cropped to the requested crop, animated inputs may stay animated, still images are resized |
| Post image | 8 MiB, JPEG, PNG, or WebP, single frame | Auto-rotated, resized to fit 2048 px, encoded as AVIF, blurhash generated |
| Voice | 2 to 600 seconds | Decoded with FFmpeg, normalized, transcoded to M4A |
| DM attachment | 25 MiB | Encrypted client-side; stored as opaque bytes |
| GIF selection | Provider limit | Downloaded and stored like a banner |

Post images are uploaded as raw bytes with `Content-Type: application/octet-stream`. The API does not trust the client filename or content type; Sharp decodes the content.

## Image pipeline

1. The request is rate-limited per user and parsed with a raw body limit.
2. Optional PhotoDNA hash matching runs when configured.
3. `withImageModeration` caps concurrent moderation uploads at four. Further requests wait; saturation returns `429 post_image_busy`.
4. Sharp decodes and encodes through the image work gate. `IMAGE_WORK_CONCURRENCY` defaults to one job per replica, with a bounded queue and a maximum wait. Input pixel limits guard against decompression bombs.
5. The image is normalized to AVIF.
6. The normalized image is sent to `nsfwcheck`.
7. A positive NSFW verdict stores the image under `flagged-images/`, records a `post_image_flags` row, and rejects the request with `422 post_image_rejected`.
8. On approval, the image is written to R2 and its metadata is saved. Draft images expire after one hour and are cleaned up.

The API keeps image processing memory bounded because a single 24 MP image can use more than 100 MiB. The Docker image sets a fixed glibc malloc threshold so freed buffers return to the operating system instead of inflating the container's resident memory.

Queue saturation returns `429 post_image_busy`. The client may retry.

## NSFW scanner

`nsfwcheck` is a FastAPI service around OpenAI `omni-moderation-2024-09-26`.

- It decodes images with Pillow, downscales to 1024 px, and sends a JPEG data URL.
- NSFW is the larger of the `sexual` and `sexual/minors` scores.
- Gore is the `violence/graphic` score.
- Upstream `429` and `5xx` responses are retried within a deadline; if no verdict is possible, it returns `503`.
- The API treats an unavailable scanner as a failed upload, not as an approval.

The API currently consumes `is_nsfw`. Gore scores are available from the worker and can be added to policy without changing the transport.

## Hash matching

When `PHOTODNA_URL` and `PHOTODNA_KEY` are set, uploads are checked against known CSAM hashes before moderation. A match is recorded in `csam_incidents` and handled through the safety workflow. The legal pages mention hash matching only while it is enabled.

## Voice

Voice uploads are decoded rather than trusted. The API reads the audio stream, measures duration from samples, rejects recordings under two seconds or over ten minutes, and generates a 48-point waveform. Drafts live for 30 minutes. Processing is coordinated through `voice_jobs` with database leases, and each pod runs at most two FFmpeg jobs.

The standalone `transcription` service is a faster-whisper worker with its own HTTP API. It is not called by the API in this tree.

## Link previews and OG cards

- Link previews fetch Open Graph metadata server-side, cache it, and store icons and preview images in R2.
- Post and profile OG cards are rendered with Satori and Sharp, cached in memory, and served by `/api/og`.
- Caddy rewrites crawler requests for post and profile URLs to the OG endpoints. If rendering fails, Caddy falls back to the SPA so the page still loads.

## Deletion

Media deletion is asynchronous. Deleting a post or account inserts rows into `media_deletions` and clears references in the owning transaction. The media lifecycle loop removes the objects from R2 and marks the deletion complete. This keeps the request path fast and makes retries safe.
