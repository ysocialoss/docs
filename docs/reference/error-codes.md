# Error codes

The API responds with a machine-readable error string, such as `invalid_content` with HTTP 400. The clients turn that string into a trace code and show it in parentheses after a generic message, for example `Something went wrong (YS-2004)`.

The mapping lives in the `shared` repository, in `sharedLogic/src/commonMain/kotlin/cc/ysocial/shared/network/TraceCodes.kt` (`TRACE_CODES`). The web client and the Android app both use it through `@ysocialoss/shared`. When you add an API error string, add it there too, in the matching range.

## Client-side codes

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-0001 | none | The server could not be reached: network failure, offline, or HTTP status 0. |
| YS-0002 | none | The response did not match the expected schema. |
| YS-0003 | none | Any other client-side failure that is not an API error. |

## 1xxx: Auth

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-1001 | `invalid_origin` | The request came from an origin the API does not accept. |
| YS-1002 | `sign_in_required` | No valid session was sent with the request. |
| YS-1003 | `onboarding_required` | The account has no handle yet and must choose one. |
| YS-1004 | `account_deleted` | The account has been deleted. |
| YS-1005 | `already_onboarded` | Onboarding was attempted for an account that is already set up. |
| YS-1006 | `invalid_login_state` | The sign-in state check failed, for example an expired or tampered login attempt. |
| YS-1007 | `invalid_provider_identity` | The identity returned by the sign-in provider was not valid. |
| YS-1008 | `login_not_configured` | The sign-in provider is not configured on the server. |
| YS-1009 | `provider_unavailable` | The sign-in provider could not be reached. |
| YS-1010 | `invalid_login_code` | The one-time app sign-in code was wrong, expired, already used, or did not match its PKCE verifier. Start a new sign-in. |
| YS-1011 | `invalid_app_redirect` | The app sign-in redirect URI is not listed in `APP_REDIRECT_URIS`. |
| YS-1012 | `invalid_code_challenge` | The app sign-in was started without a valid S256 PKCE code challenge. |

## 2xxx: Posts

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-2001 | `post_not_found` | The post does not exist or is no longer available. |
| YS-2002 | `not_post_author` | The caller tried to change a post they did not write. |
| YS-2003 | `edit_window_expired` | The post is past its edit window. |
| YS-2004 | `invalid_content` | The post body failed validation (see `api/src/posts.ts`). |
| YS-2005 | `invalid_post_id` | The post ID is malformed. |
| YS-2006 | `post_id_conflict` | A retried post reused an ID with different content. |
| YS-2007 | `invalid_topic` | The topic is not valid. |
| YS-2008 | `poll_not_found` | The poll does not exist. |
| YS-2009 | `invalid_poll_option` | The chosen poll option does not belong to this poll. |
| YS-2011 | `poll_is_anonymous` | The request needed poll voter identity, but the poll is anonymous. |
| YS-2012 | `invalid_repost` | The repost target is not valid. |
| YS-2013 | `invalid_pin` | The post cannot be pinned, for example because it is a reply. |

## 3xxx: Profiles

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-3001 | `profile_not_found` | The profile does not exist. |
| YS-3002 | `invalid_profile` | The profile details failed validation. |
| YS-3003 | `invalid_handle` | The handle is malformed or unavailable. |
| YS-3004 | `cannot_follow_self` | The caller tried to follow their own profile. |
| YS-3005 | `invalid_paint` | The name paint request is not valid. |
| YS-3006 | `paint_not_found` | The name paint does not exist. |
| YS-3007 | `paint_not_owned` | The caller does not own this name paint. |
| YS-3008 | `invalid_advent_door` | The advent calendar year or door number is malformed. |
| YS-3009 | `advent_door_closed` | The advent calendar door is not open today, either still locked or already past. |
| YS-3010 | `advent_reward_not_found` | The advent calendar reward has not been received yet, so it cannot be switched on. |

## 4xxx: Paging, inbox, and push

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-4001 | `invalid_cursor` | The pagination cursor is malformed or stale. |
| YS-4002 | `invalid_activity_query` | The activity query parameters are not valid. |
| YS-4003 | `invalid_notification_id` | The notification ID is malformed. |
| YS-4004 | `invalid_notification_query` | The notification query parameters are not valid. |
| YS-4005 | `invalid_push_mute` | The push mute request is not valid. |
| YS-4006 | `push_not_configured` | Push notifications are not configured on the server. |
| YS-4007 | `invalid_push_subscription` | The push subscription is malformed. |
| YS-4008 | `notification_not_found` | The notification does not exist. |
| YS-4009 | `push_subscription_not_found` | The push subscription does not exist. |
| YS-4010 | `invalid_feed_events` | A batch of feed activity events failed validation. |
| YS-4011 | `invalid_feed_preferences` | The feed preferences update is not valid. |

## 5xxx: Media

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-5001 | `invalid_avatar` | The avatar image could not be read or is not allowed. |
| YS-5002 | `avatar_png_required` | The avatar must be sent as PNG. |
| YS-5003 | `avatar_not_found` | The avatar does not exist. |
| YS-5004 | `avatar_storage_not_configured` | Avatar storage is not configured on the server. |
| YS-5005 | `avatar_storage_unavailable` | Avatar storage could not be reached. |
| YS-5006 | `invalid_banner` | The banner image could not be read or is not allowed. |
| YS-5007 | `invalid_banner_crop` | The banner crop values are not valid. |
| YS-5008 | `banner_not_found` | The banner does not exist. |
| YS-5009 | `avatar_in_use` | The avatar is still referenced and cannot be removed. |
| YS-5010 | `invalid_voice` | The voice recording could not be read. |
| YS-5011 | `voice_too_short` | The voice recording is shorter than 2 seconds. |
| YS-5012 | `voice_too_long` | The voice recording is longer than 10 minutes. |
| YS-5013 | `invalid_voice_selection` | The voice recording expired or was already used. |
| YS-5014 | `voice_audio_required` | The request did not include audio. |
| YS-5015 | `voice_not_found` | The voice message does not exist. |
| YS-5016 | `voice_processing_unavailable` | Voice processing is unavailable. |
| YS-5017 | `voice_processing_busy` | Voice processing is at capacity. The client retries this automatically. |
| YS-5018 | `voice_not_configured` | Voice processing is not configured on the server. |
| YS-5019 | `invalid_post_image` | The post image could not be read or is not allowed. |
| YS-5020 | `post_image_rejected` | The post image was rejected by image screening. |
| YS-5021 | `post_image_check_unavailable` | Image screening could not be reached, so the image was not accepted. |
| YS-5022 | `post_image_busy` | Image processing is at capacity. Try again shortly. |
| YS-5023 | `post_image_draft_limit` | Too many uploaded images (16) are waiting to be used in a post. |
| YS-5024 | `invalid_post_image_selection` | An image attached to the post was not uploaded by the caller or is no longer available. |
| YS-5025 | `post_image_not_found` | The post image does not exist. |
| YS-5026 | `post_image_upload_forbidden` | The account is not approved or is banned, so it cannot upload images. |
| YS-5027 | `post_draft_limit` | The account has reached its maximum number of drafts. |
| YS-5028 | `invalid_draft` | The draft failed validation. |
| YS-5029 | `invalid_draft_attachment` | An image attached to the draft does not belong to the caller. |
| YS-5030 | `draft_not_found` | The draft does not exist. |
| YS-5031 | `feed_anchor_not_found` | The feed entry used as the paging anchor does not exist. |
| YS-5032 | `invalid_audio` | The uploaded audio file could not be read. |
| YS-5033 | `audio_too_short` | The uploaded audio file is shorter than 2 seconds. |
| YS-5034 | `audio_too_long` | The uploaded audio file is longer than 10 minutes. |
| YS-5035 | `audio_format_required` | The upload is not an MP3, WAV, FLAC, or M4A file. |

## 6xxx: GIFs

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-6001 | `invalid_gif_selection` | The GIF selection expired or is not valid. |
| YS-6002 | `invalid_search` | The search query is not valid. |
| YS-6003 | `gif_search_limit` | The GIF search rate limit was reached. |
| YS-6004 | `gif_search_unavailable` | The GIF provider could not be reached. |
| YS-6005 | `klipy_not_configured` | The GIF provider is not configured on the server. |

## 7xxx: API plumbing

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-7001 | `route_not_found` | No route matches the request (HTTP 404). |
| YS-7002 | `unexpected_response` | The API response did not match what the client expected. |

## 8xxx: Reports, contact, and blocks

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-8001 | `invalid_report` | The report is not valid, for example the reported message context does not match. |
| YS-8002 | `own_content` | The caller tried to report their own post or profile. |
| YS-8003 | `report_rate_limited` | The caller sent too many reports in a short time. |
| YS-8004 | `blocked` | One of the two accounts has blocked the other. |
| YS-8005 | `invalid_contact_message` | The contact form message failed validation. |
| YS-8006 | `contact_rate_limited` | The caller sent too many contact messages in a short time. |

## 91xx: Connections and domains

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-9101 | `invalid_connection` | The connected account request is not valid. |
| YS-9102 | `invalid_profile_link` | The profile link could not be matched to an account on that service. |
| YS-9103 | `connection_already_connected` | This account is already connected. |
| YS-9104 | `invalid_domain` | The domain name is not valid. |
| YS-9105 | `domain_taken` | Another account already uses this domain. |
| YS-9106 | `domain_exists` | The caller already added this domain. |
| YS-9107 | `domain_limit` | The caller has reached the maximum number of domains. |
| YS-9108 | `domain_record_missing` | The DNS verification record was not found. |
| YS-9109 | `domain_not_found` | The domain does not exist. |
| YS-9110 | `domain_connect_unsupported` | The domain's DNS provider does not support Domain Connect. |
| YS-9111 | `domain_connect_unavailable` | The DNS provider's Domain Connect settings could not be read. |
| YS-9112 | `domain_already_verified` | The domain is already verified. |

## 92xx: Invites

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-9201 | `invite_limit_reached` | The caller has used all their invites. |
| YS-9202 | `invite_invalid` | The invite code is malformed, used, or expired. |
| YS-9203 | `invite_not_found` | The invite does not exist. |
| YS-9204 | `already_approved` | The account is already approved, so it cannot redeem an invite. |

## 93xx: Translation

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-9301 | `translate_unavailable` | Translation is not configured or LibreTranslate could not be reached. |
| YS-9302 | `translate_limit` | The caller reached the translation limit (40 per 10 minutes). |
| YS-9303 | `translate_unsupported` | The language of the post is not supported. |
| YS-9304 | `translate_busy` | Translation is at capacity. Try again shortly. |
| YS-9305 | `invalid_translation` | The translation request is not valid. |

## 94xx: Voice chats

| Code | Error string | Meaning |
| --- | --- | --- |
| YS-9401 | `voice_chats_unavailable` | Voice chats are not configured on the server or the media server cannot be reached. |
| YS-9402 | `voice_chat_not_found` | The voice chat does not exist or the caller may not see it. |
| YS-9403 | `voice_chat_ended` | The voice chat has ended. |
| YS-9404 | `voice_chat_full` | The voice chat has reached `VOICE_CHAT_MAX_PARTICIPANTS`. |
| YS-9405 | `voice_chat_removed` | The host or a vote removed the caller from this voice chat. |
| YS-9406 | `voice_chat_already_live` | The caller already hosts a voice chat that people are in. |
| YS-9407 | `invalid_voice_chat_invitees` | An invite-only voice chat needs at least one person who may be invited. |
| YS-9408 | `invalid_voice_chat_state` | The mute, deafen, or vote request body is not valid. |
| YS-9409 | `not_in_voice_chat` | The caller must be in the voice chat to do this. |
| YS-9410 | `not_voice_chat_host` | Only the host can do this. |
| YS-9411 | `voice_chat_participant_not_found` | The person is not in the voice chat. |
| YS-9412 | `vote_kick_unavailable` | Too few people are in the voice chat to vote someone out. |
| YS-9413 | `invalid_user_id` | The user ID is malformed or refers to the caller. |

## Events

Event errors are not in `TRACE_CODES` yet, so they get a hashed code in the 9xxx range (see below). Search for the error string, not the number.

| Error string | Meaning |
| --- | --- |
| `event_not_found` | The event does not exist or is not public. |
| `event_closed` | The event is archived and no longer accepts changes. |
| `event_slug_taken` | An event already uses this address. |
| `invalid_event` | The event details failed validation. |
| `invalid_event_stages` | The stage schedule is not valid, for example overlapping or ending before it starts. |
| `event_needs_stages` | An event needs at least one stage before it can be published. |
| `event_fields_locked` | Entries already exist, so existing form fields cannot be removed or changed to another type. |
| `invalid_event_asset` | The cover image does not belong to this event. |
| `event_not_deletable` | Only draft events without entries can be deleted. |
| `gallery_not_open` | The entries are not public at this stage of the event. |
| `submissions_closed` | The event is not accepting entries right now. |
| `voting_closed` | The event is not open for voting right now. |
| `submission_limit_reached` | The per-person entry limit for this event was reached. |
| `submission_not_found` | The entry does not exist or does not belong to the caller. |
| `submission_withdrawn` | The entry was withdrawn and cannot be changed. |
| `submission_locked` | The entry can no longer be withdrawn because voting has started. |
| `invalid_event_submission` | The entry does not match the event's form. |
| `invalid_event_image` | An image in the entry was not uploaded by the caller for this event. |
| `event_image_not_found` | The event image does not exist or is not visible to the caller. |
| `event_image_limit` | Too many uploaded images are waiting to be used in an entry. |
| `vote_limit_reached` | The caller has used all their votes in this event. |
| `own_submission` | Entries cannot be voted for by their author. |
| `account_too_new` | The account is too new to take part in this event. |
| `results_not_published` | The results have not been published yet. |
| `invalid_review` | The review decision is not valid. |
| `feedback_required` | Rejecting an entry needs a reason that is shown to its author. |
| `invalid_results` | The list of winners is not valid. |

## 9xxx: Unlisted errors

An error string that is not in `TRACE_CODES` gets a code from 9000 to 9999. The number is a hash of the HTTP status and the error string (`"$status:$code"`), so the same error always gets the same code. The number itself carries no meaning and can collide with a listed 91xx to 94xx code. To find the cause, search the codebase for the error string shown in the request or logs.
