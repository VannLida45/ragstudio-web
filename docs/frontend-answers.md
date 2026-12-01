# Admin screens: backend answers (2026-11-06)

Answers to the "Admin screens: backend gap check" questions, checked against the backend code.

## Answers
- **Q1** `cards.users.active`: signed in during the last 30 days (any authenticated request, counted once per UTC day). Sending a message does not count. registered, active and unverified **include admins**.
- **Q2** `published`: ACTIVE only (PAUSED not counted), in both cards and trends.
- **Q3** trends: `activeUsers` = users who signed in during the 30 days ending on the point's snapshot day. `chatbots` is the running total at the end of the point, not the number created. `storageUsedBytes` is the platform total at the end of the point.
- **Q4** top-users: limit default 10, max 50. Sorted by tokens, highest first. tokens = input + output. Playground is excluded.
- **Q5** token-usage/models: chat answers only. No embedding or document-indexing tokens.
- **Q6** signupMethod: `EMAIL | GOOGLE | GITHUB`.
- **Q7** Force logout and Set quota: the reason is **required** (every admin action is audited with its reason). Add a reason field to both pop-ups.
- **Q8** Approve appeal: the reason is **required** (product rule and API agree). Add a reason field.
- **Q9** Disable: will be refused for PENDING (and DRAFT). Only ACTIVE or PAUSED can be disabled. Re-enable always gives PAUSED.
- **Q10** `sources` shape: `[{markerNo, documentId, documentName, snippet, locationLabel, chunkId}]`. There is no page or file type; show `locationLabel` (it contains the page). The typed field ships with the chat-service change.
- **Q11** Gateway 404 on `/api/admin/moderation/**`: the contract routes it to chat-service. We asked DevOps to check the edge gateway.
- **Q12** Admins cannot call `/api/analytics/chatbots/{id}/...` for other owners (404). Use the new `GET /api/admin/analytics/chatbots?ownerId=`.
- **Q13** Sessions: Keycloak gives IP address, start time, last seen and client names only. Drop the device and location columns.
- **Q14** LLM health: analytics-notification, at `GET /api/admin/analytics/llm-health` (server and status). No per-model latency, so hide those columns.
- **Q15** Every day boundary ("today", "this month", from/to dates) is **UTC**.

## Available now (account-service, dev)
- `GET /api/admin/users`: new params `signupMethod`, `overQuota`, `lastLoginBefore` (never signed in also matches), `ids` (comma-separated, max 100).
- `GET /api/admin/users/{userId}/sessions`: `[{sessionId, ipAddress, startedAt, lastSeenAt, clients[]}]`.
- Owner, admin, decidedBy and top-user names: one call per page, `GET /api/admin/users?ids=a,b,c&size=N`, instead of a call per row.

## Coming (other services)
- chatbot: `ownerId` and `ids` filters and `channels` on the admin chatbot list; `GET /api/admin/chatbots/{id}`; appeals
  `decidedFrom`/`decidedTo`, `chatbotStatus`, `chatbotDisabledReason`; `GET /api/admin/appeals/{id}`.
- chat: `GET /api/admin/moderation/chatbots` (chatbotId, openReports, lastReportAt; join names and status via the `ids` filters); typed `sources`;
  a platform "live sessions now" count.
- analytics: `messagesByChannel` on trends, `inputTokens`/`outputTokens` on top-users (zero for days before the change),
  `/api/admin/analytics/channels`, `/users`, `/chatbots`, `/llm-health`, and maybe `chatbots.byStatus` on cards.

## Remove from the UI
- "Archived" group in the chatbots donut: no such status. Use DRAFT, PENDING, ACTIVE, PAUSED, DISABLED.
- Sessions card: peak today and sessions-per-hour chart (only "now" will exist).
- LLM card: per-model latency, status and note rows.
- Appeal reference "#APL-1042".
- Device and location in the user's sessions list.

## Frontend decisions (Dara, 2026-11-06)

What the frontend team decided after reading the answers above. Where this differs from an answer, this section wins.

- **Q7** Force logout and Set quota: the reason is required. The frontend adds a reason field to both pop-ups. It is saved in the audit log.
- **Q8** Approve appeal: the reason is **optional**, as the product rule says. The backend is changing the API so approve works without a reason.
- **Q15** The API keeps UTC. The frontend shows every time in the time zone of the viewer's computer (UTC+7 for our admins today), and sends date-time filters in that time zone. Daily totals that the backend already counted cannot be moved by the frontend, so they show "(UTC)" for now. **Request to the backend:** add an optional `timezone` query parameter (for example `timezone=Asia/Phnom_Penh`) to the analytics endpoints that count by day (`cards`, `trends`, `channels`, `top-users`, and the new `users` and `chatbots`). Without it they stay in UTC, so user pages do not change. Admin pages send the admin's time zone, and user pages can later send each user's own.
- **"Remove from the UI" items:** do not remove them yet. Each one shows "XXX" until the team decides whether to remove it or ask the backend for the data. This covers the "Archived" group, peak sessions and sessions per hour, per-model latency, status and note, the appeal reference, and device and location in the sessions list.
- **Any other UI with no data yet:** shows "XXX" too, never mock numbers. A chart or list shows its empty frame with "XXX" in the middle.
