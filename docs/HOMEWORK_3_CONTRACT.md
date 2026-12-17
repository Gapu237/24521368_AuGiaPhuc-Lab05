# Homework 3 — Chat and deployment contract

Part 2 Slide 32 reference unavailable; endpoints are provisional.

| API | Contract |
|---|---|
| GET /api/v2/chat/health | Sanitized provider and DB readiness, no credential values. |
| GET /api/v2/chat/rooms/:room/messages | Firebase Bearer token required; latest 100 saved messages of only the chosen room. |
| POST /api/v2/chat/rooms/:room/messages | Firebase Bearer required; strict {text: 1–1000 chars}; derives sender from verified token; inserts into MongoDB; 201. |
| POST /api/v2/chat/pusher/auth | Firebase Bearer required; strict socket_id and channel_name allowlist; returns Pusher private-channel auth. |

Invalid/missing/expired token -> 401. Allowed room IDs: community-appeal and hen-ho-nhung-khong-yeu. Each room has a distinct private Pusher channel. All valid signed-in users may join either community room. Messages are rendered as text, not HTML. No public chat or provider-auth bypass.

Persistence flow: client -> verified API -> MongoDB ChatMessage insert -> one collection-scoped filtered change stream -> Pusher private channel -> subscribed clients. HTTP receipt and events deduplicated by _id. History reloads on room switch and subscription success. One client socket per signed-in UID while Chat is mounted; changing room unsubscribes old channel and subscribes new; send does not create sockets. On unmount disconnects. A disconnected Pusher service can recover persisted history by switching room; no claim of zero loss of events without history.

Live acceptance checklist (not yet verified):
- Two authenticated Chrome sessions use different rooms; no cross-room leakage.
- Send 21+ messages; one active WebSocket; each message rendered once; reload persists.
- Missing and malformed Bearer receive 401; no untrusted sender field accepted.
- At chat container width <600px, drawer toggles aria-expanded with 44px min buttons; desktop shows side panel.
- Run Lighthouse accessibility on signed-in UI; record actual score; target >=95.
- Live HTTPS URL not yet created. Render Blueprint provided; release security gate prevents deployment while audit has high/critical advisories.
