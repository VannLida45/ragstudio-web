# Admin screens: backend gap check

First checked on 2026-11-06 against the dev Swagger of all 5 services (account, chatbot, knowledge, chat, analytics-notification), `docs/frontend-api-guide.md` and the product rules in `CLAUDE.md`. No `/internal/...` or `/telegram/webhook/...` endpoint is used.

Status words:

- **OK**: one endpoint has it.
- **Hybrid, one call**: solved by loading another endpoint once (for example the models list, or a list with `size=1` to read `totalItems`).
- **Hybrid, per row**: works today only by calling an endpoint for each row. A backend request is listed for it.
- **Missing**: the backend must change.
- **Remove from UI**: the screen shows something that breaks a product rule.
- **Unknown**: Swagger does not say. See the questions at the end.

## 0. Re-check 2026-11-06 (after the backend deploy)

Checked again against the 5 dev Swagger files, `docs/frontend-answers.md` (its "Frontend decisions" win) and `CLAUDE.md`.

Gateway check: a GET without a token returns `401` on every admin path below, so each path is routed. An unknown path (`/api/doesnotexist`) returns `404`, so a `401` really means routed.

- **Moderation:** `/api/admin/moderation/reports`, `/reports/{reportId}` and `/chatbots`.
- **Chat:** `/api/admin/chat/sessions/live`.
- **Analytics:** `/api/admin/analytics/llm-health`, `/channels`, `/users` and `/chatbots`.
- **Chatbots and appeals:** `/api/admin/chatbots/{id}` and `/api/admin/appeals/{id}`.
- **Users:** `/api/admin/users/{userId}/sessions`.

Only the moderation `404` problem from the first check is fixed.

### 0.1 Screens

| Screen | Status | What is missing |
|---|---|---|
| Audit log (`/admin/audit-log`), the 3 monitoring cards | **Ready to connect** | The log is already connected. These parts keep "XXX": peak sessions, sessions per hour, "models loaded", and latency and status per model. The live sessions path differs from our code comment (see 0.4). |
| Platform overview (`/admin`) | **Ready to connect** | All the numbers exist. Same "XXX" parts as the audit log cards. Daily totals show "(UTC)" until `timezone` exists. |
| Users (`/admin/users`, `/admin/users/[userId]`) | **Ready to connect** | All the data exists. Frontend work: add a required reason field to the Force logout and Set quota pop-ups. "XXX" for device and location in the sessions list. |
| Platform analytics (`/admin/analytics`) | **Ready to connect** | "XXX" for the "Archived" group. "Created in the period" has no exact number (Q-R3). "(UTC)" label until `timezone` exists. |
| Appeals (`/admin/appeals`, `/admin/appeals/[appealId]`) | **Partly ready** | Approve still **requires** a reason in the API, but our decision is optional (Q-R1). "XXX" for the reference "#APL-1042". |
| Moderation (`/admin/moderation`, `/admin/moderation/[chatbotId]`) | **Partly ready** | `GET /api/admin/moderation/chatbots` has **no status filter**, so the Status menu cannot work with paging (Q-R4). Sources have no file type, so that part shows "XXX" (the page is in `locationLabel`). |

### 0.2 Backend requests from the first check

| Request | Result | Note |
|---|---|---|
| account `GET /api/admin/users`: `signupMethod` | Done | `EMAIL \| GOOGLE \| GITHUB` |
| account `GET /api/admin/users`: `overQuota` | Done | `true` = at or over a limit, `false` = under both |
| account `GET /api/admin/users`: `lastLoginBefore` | Done | Users who never signed in match too |
| account `GET /api/admin/users`: `ids` (new, not asked) | Done | Up to 100. Swagger types it as an array; the description says comma-separated. Use this to load names for a page of rows in one call. |
| account `GET /api/admin/users/{userId}/sessions` | Changed | `[{ sessionId, ipAddress, startedAt, lastSeenAt, clients: string[] }]`. No `device` or `location`. |
| chatbot `GET /api/admin/chatbots`: `ownerId` | Done | |
| chatbot `GET /api/admin/chatbots`: `channels` field | Done | `channels: (PUBLIC_LINK \| WIDGET \| TELEGRAM)[]` on each row. There is also a new `ids` filter. |
| chatbot `GET /api/admin/chatbots/{id}` | Done | Same shape as a list row |
| chatbot `GET /api/admin/appeals`: `chatbotStatus`, `chatbotDisabledReason` | Done | |
| chatbot `GET /api/admin/appeals`: `decidedFrom`, `decidedTo` | Done | `date-time`. From is inclusive, to is exclusive. |
| chatbot `GET /api/admin/appeals/{id}` | Done | |
| chatbot appeals: `ownerName`, `ownerEmail`, `decidedByName` | Changed | Not added. Use `GET /api/admin/users?ids=` once per page. No change needed. |
| chatbot appeals: `reference` | Not yet | Backend said to remove it; we show "XXX" for now. |
| chat: route `/api/admin/moderation/**` in the gateway | Done | `401` now, not `404` |
| chat `ReportResponse.sources`: typed | Changed | `[{ markerNo, documentId, documentName, snippet, locationLabel, chunkId }]`. No file type and no separate page number. |
| chat `GET /api/admin/moderation/chatbots` | Changed | Returns only `chatbotId`, `openReports`, `lastReportAt`. `sort` = `openReports,desc` (default), `openReports,asc` or `lastReportAt,desc`. No `status` filter. Names, status, channels and owner come from `GET /api/admin/chatbots?ids=` and `GET /api/admin/users?ids=`. |
| chat: live sessions | Changed | `GET /api/admin/chat/sessions/live` → `{ now }`. The path is not `/api/admin/analytics/sessions`. No peak and no per-hour data. |
| analytics `cards.openReportChatbots` | Not yet | Not needed: use `totalItems` of `GET /api/admin/moderation/chatbots`. |
| analytics `cards.chatbots.byStatus` | Done | `byStatus: { [status]: integer }`. The keys are not listed (Q-R2). |
| analytics `trends.points[].messagesByChannel` | Done | `{ [channel]: integer }`. The keys are not listed (Q-R2). |
| analytics `trends.points[].chatbotsCreated` | Not yet | `chatbots` is a running total (Q3), so the number created is still missing (Q-R3). |
| analytics `top-users`: `inputTokens`, `outputTokens` | Done | Zero for days before the change |
| analytics `top-users`: `fullName`, `email`, `botCount` | Changed | Not added. Use `GET /api/admin/users?ids=` (it has `quota.botCount`). |
| analytics `GET /api/admin/analytics/channels` | Done | `?from&to` (dates) → `{ from, to, channels: [{ channel, messages }] }` |
| analytics `GET /api/admin/analytics/users` | Done | `?userIds` (required, max 100), `from`, `to` → `{ users: [{ userId, messages, tokens }] }` |
| analytics `GET /api/admin/analytics/chatbots` | Done | `?ownerId` (required), `from`, `to` → `{ chatbots: [{ chatbotId, messages }] }` |
| analytics `GET /api/admin/analytics/llm-health` | Changed | `{ server, status: HEALTHY \| DOWN, checkedAt }`. No "models loaded" and nothing per model. |

### 0.3 Our decisions

| Decision | In Swagger now | Result |
|---|---|---|
| Approve appeal: reason **optional** | `POST /api/admin/appeals/{id}/approve` still takes `AdminReasonRequest` (`reason` required) and lists `400 REASON_REQUIRED` | **Not yet**. The backend said it is changing this. Until then, an approve with an empty reason fails. |
| Force logout: reason **required** | `POST /api/admin/users/{userId}/logout`: `reason` required, max 1000 | Done. Frontend work: add the field. |
| Set quota: reason **required** | `PUT /api/admin/users/{userId}/quota`: `reason` required, max 1000 | Done. Frontend work: add the field. |
| Disable only for ACTIVE or PAUSED | `POST /api/admin/chatbots/{id}/disable`: "A DRAFT or PENDING chatbot is rejected with 409" | Done |
| Optional `timezone` on the analytics endpoints that count by day | Not on `cards`, `trends`, `channels`, `top-users`, `users` or `chatbots` | **Not yet**. Keep the "(UTC)" label. |

Reason length: the account service allows 1000 characters and the chatbot service 500. The UI uses 500 everywhere (`MODERATION_REASON_MAX`), which fits both.

### 0.4 The "XXX" parts

The code shows "XXX" only on the 3 monitoring cards (search `NO-API:`). Here is what the backend has for them now:

| UI part (file) | Backend data now? | Endpoint |
|---|---|---|
| Sessions: live now (`sessions-card.tsx`) | **Yes** | `GET /api/admin/chat/sessions/live` → `now`. Update the `NO-API` comment, which names `/api/admin/analytics/sessions`. |
| Sessions: "Peak today XXX at XXX" | No | Not planned (backend: "only now will exist") |
| Sessions: per-hour chart | No | Not planned |
| Channel activity: messages today per channel (`channel-activity-card.tsx`) | **Yes** | `GET /api/admin/analytics/channels?from=<today UTC>&to=<today UTC>` |
| Channel activity: weekly change | **Yes**, with two calls | `channels` for this week and for last week; the frontend compares them |
| LLM: server name and health (`llm-status-card.tsx`) | **Yes** | `GET /api/admin/analytics/llm-health` → `server`, `status` |
| LLM: "N models loaded" | No | Not in `llm-health` (Q-R6) |
| LLM: latency per model | No | Not planned |
| LLM: status per model | No | Not planned |

Parts that will show "XXX" when the other screens are connected (the frontend decision says not to remove them yet):

- **Analytics:** the "Archived" group.
- **Users:** device and location in the sessions list.
- **Appeals:** the reference.
- **Moderation:** the file type of a source.

### 0.5 New questions

- **Q-R1** Approve appeal: when will `reason` become optional? Will it use `OptionalReasonRequest` and drop `REASON_REQUIRED`?
- **Q-R2** `messagesByChannel` and `byStatus` are maps with no listed keys.
  - Are the keys exactly `PLAYGROUND, PUBLIC_LINK, WIDGET, TELEGRAM` and `DRAFT, PENDING, ACTIVE, PAUSED, DISABLED`?
  - Is every key always present (0 when empty)?
- **Q-R3** "Chatbots created in the period": `trends.points[].chatbots` is a running total. A difference of totals is net growth, so it is wrong when bots are deleted. Can you add `chatbotsCreated: integer` per point?
- **Q-R4** `GET /api/admin/moderation/chatbots` has no status filter. Can you add `status: ACTIVE | PAUSED | DISABLED`? Can a DRAFT or PENDING chatbot appear in this list?
- **Q-R5** Live sessions:
  - How long does a guest session last before it expires?
  - Is "not yet expired" the same as "live now"?
- **Q-R6** `llm-health`: can it return how many models are loaded on the server? Or should we drop "models loaded"?
- **Q-R7** The new analytics endpoints (`channels`, `users`, `chatbots`):
  - Is `to` inclusive?
  - Which range is used when `from` and `to` are left out?
- **Q-R8** `ids` and `userIds`: Swagger says array, the description says comma-separated. Do both `ids=a,b` and `ids=a&ids=b` work?
- **Q-R9** The optional `timezone` parameter on the daily analytics endpoints (our request in `frontend-answers.md`): is it planned, and when?

## 1. Summary (first check)

| Screen | Needs | OK | Hybrid, one call | Hybrid, per row | Missing | Remove | Unknown |
|---|---|---|---|---|---|---|---|
| Platform overview `/admin` | 20 | 9 | 1 | 0 | 8 | 0 | 2 |
| Platform analytics `/admin/analytics` | 16 | 4 | 3 | 2 | 2 | 1 | 4 |
| Users `/admin/users`, `/admin/users/[userId]` | 31 | 15 | 5 | 0 | 8 | 0 | 3 |
| Moderation `/admin/moderation`, `/admin/moderation/[chatbotId]` | 18 | 7 | 2 | 1 | 6 | 0 | 2 |
| Appeals `/admin/appeals`, `/admin/appeals/[appealId]` | 16 | 8 | 0 | 2 | 5 | 0 | 1 |
| Audit log `/admin/audit-log` (with 3 monitoring cards) | 10 | 5 | 2 | 0 | 3 | 0 | 0 |
| **Total** | **111** | **48** | **13** | **5** | **32** | **1** | **12** |

The biggest gaps:

1. **Monitoring** (live sessions, channel activity, LLM health) has no endpoint at all. It is shown on two screens: the overview and the audit log.
2. **Moderation** has no list of reported chatbots and no admin "get one chatbot". Also, the guide says the gateway still returns `404` for `/api/admin/moderation/reports`.
3. **Users** has no filters for sign-up method, over quota or inactive, no per-user message counts, no chatbots-by-owner and no sessions list.
4. **Appeals** has no "get one appeal", and the list is missing the chatbot's status and its disable reason.

## 2. Per screen (first check)

### 2.1 Platform overview (`/admin`)

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Registered users | "Registered users" card, big number | `GET /api/admin/analytics/cards` → `users.registered` | OK | Do admins count too? See Q1. |
| Active users (30 days) | "Registered users" card, "Active (30 days)" | `cards` → `users.active` | Unknown | The period of `active` is not given. Q1. |
| Unverified users | "Registered users" card, "Unverified" | `cards` → `users.unverified` | OK | |
| Chatbots total | "Chatbots" card | `cards` → `chatbots.total` | OK | |
| Published chatbots | "Chatbots" card, "Published" | `cards` → `chatbots.published` | Unknown | ACTIVE only, or ACTIVE + PAUSED? Q2. |
| Messages today | "Messages" card | `cards` → `messages.today` | OK | Which time zone is "today"? Q15. |
| Change vs yesterday (%) | "Messages" card | `cards` → `messages.today`, `messages.yesterday` | OK | The frontend works out the percent. |
| This month and change vs last month | "Messages" card | `cards` → `messages.thisMonth`, `messages.lastMonth` | OK | The frontend works out the percent. |
| Open reports | "Open reports" card | `cards` → `openReports` | OK | |
| "across N chatbots" | "Open reports" card note | none | Missing | Add `openReportChatbots` to cards, or use the new moderation list (see 7.3). |
| Pending appeals | "Pending appeals" card | `cards` → `pendingAppeals` | OK | |
| Live sessions now | Sessions card | none | Missing | New endpoint (7.4). |
| Peak today, value and time | Sessions card | none | Missing | New endpoint (7.4). |
| Sessions per hour today | Sessions card chart | none | Missing | New endpoint (7.4). |
| Messages today per channel | Channel activity card bars | none | Missing | There is only a per-chatbot breakdown. New platform endpoint (7.4). |
| Weekly change of the busiest channel | Channel activity card | none | Missing | Same new endpoint with `from`/`to`. The frontend compares two weeks. |
| LLM server name, health, models loaded | LLM status card header | none | Missing | New endpoint. Which service owns it? Q14. |
| Latency, status and note per model | LLM status card rows | none | Missing | Same new endpoint. |
| Default chat, fallback and embedding model names | LLM status card rows | `GET /api/admin/models` | Hybrid, one call | `defaultChat`, `systemFallback`, `defaultEmbedding` flags. |
| Switch system fallback | LLM status card button | `POST /api/admin/models/{id}/fallback` | OK | The reason is optional. |

### 2.2 Platform analytics (`/admin/analytics`)

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Daily (14 days), weekly (8 weeks), monthly (6 months) | Time range switch | `GET /api/admin/analytics/trends?granularity=&from=&to=` | OK | |
| New users per point | New users chart | `trends` → `points[].newUsers` | OK | |
| Active users per point | Active users chart | `trends` → `points[].activeUsers` | Unknown | Does it mean signed in, or sent a message? Counted once per point or once per day? Q3. |
| Active users of the period before | Active users chart, dashed line | `trends` called again for the period before | Hybrid, one call | |
| Messages per point | Messages chart total | `trends` → `points[].messages` | OK | |
| Messages per channel per point | Messages chart (stacked by channel) | none | Missing | Add a per-channel split to the trend points (7.4). |
| Storage used per point | Storage chart | `trends` → `points[].storageUsedBytes` | Unknown | The total at the end of the point, or the amount added in it? Q3. |
| Chatbots by status | Chatbots donut | `GET /api/admin/chatbots?status=X&size=1` → `totalItems`, once per status | Hybrid, one call | 5 small calls. A count by status in `cards` would be simpler (Nice to have). |
| "Archived" group | Chatbots donut | none | Remove from UI | ARCHIVED is not a chatbot status. See section 5. |
| Chatbots created in the period | Chatbots donut note | `trends` → `points[].chatbots`? | Unknown | Is `chatbots` the total at that time, or the number created in it? Q3. |
| Tokens per model, with names | Tokens by model | `GET /api/admin/analytics/token-usage/models` (sum of `points[].tokens`) + `GET /api/admin/models` | Hybrid, one call | Are embedding tokens included? Q5. |
| Rank, total tokens, messages | Top users table | `GET /api/admin/analytics/top-users?from=&to=&limit=` | OK | |
| User name and email | Top users table | `GET /api/admin/users/{userId}` for each row | Hybrid, per row | Request: add `fullName`, `email` (7.4). |
| Chatbots per user | Top users table "Chatbots" | `GET /api/admin/users/{userId}` → `quota.botCount` for each row | Hybrid, per row | Request: add `botCount` (7.4). |
| Input and output tokens | Top users table "Input", "Output" | none | Missing | Only `tokens` (total). Add a split, or remove the two columns. |
| Top users in the last 30 days, with paging | Top users table | `top-users` with `limit` | Unknown | The largest and default `limit`, and the sort order, are not given. Q4. |

### 2.3 Users (`/admin/users` and `/admin/users/[userId]`)

List page:

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Total users | "Total users" card | `GET /api/admin/users?role=USER&size=1` → `totalItems` | Hybrid, one call | |
| Active users and "% of registered" | "Active users" card | `GET /api/admin/users?role=USER&status=ACTIVE&size=1` → `totalItems` | Hybrid, one call | Here "active" means status ACTIVE. |
| Unverified users | "Unverified users" card | same, `status=UNVERIFIED` | Hybrid, one call | |
| Suspended users | "Suspended users" card | same, `status=SUSPENDED` | Hybrid, one call | |
| Name and email | Table "User" | `GET /api/admin/users` → `fullName`, `email` | OK | |
| Sign-up method | Table "Sign-up" | `signupMethod` | OK | Its values are not listed. Q6. |
| Status | Table "Status" | `status` | OK | |
| Chatbots used | Table "Bots" | `quota.botCount` | OK | |
| Storage used | Table "Storage" | `quota.storageUsedBytes` | OK | |
| Messages this month | Table "Msgs / mo" | none | Missing | New analytics endpoint (7.4). |
| Last login | Table "Last login" | `lastLoginAt` | OK | |
| Created | Table "Created" | `createdAt` | OK | |
| Quota | Table "Quota" | `quota.maxBots`, `quota.maxStorageBytes` | OK | |
| Status filter | "Status" menu | `status` query param | OK | |
| Sign-up filter | "Sign-up" menu | none | Missing | Add a `signupMethod` query param. |
| Over quota filter | "Over quota" chip | none | Missing | Add an `overQuota` query param. |
| Inactive 30+ days filter | "Inactive 30+ days" chip | none | Missing | Add a `lastLoginBefore` query param. |
| Paging | Table pages | `page`, `size` | OK | |
| Only owners, not admins | Whole table | `role=USER` | OK | |
| Suspend, Reactivate, Reset MFA (reason required) | Manage pop-up | `POST .../suspend`, `.../reactivate`, `.../reset-mfa` with `{ reason }` | OK | |
| Force logout (the UI asks for no reason) | Manage pop-up and detail button | `POST /api/admin/users/{userId}/logout` with `AdminReasonRequest` | Unknown | Is `reason` required? Q7. |
| Set quota (the UI asks for no reason) | Set quota pop-up | `PUT /api/admin/users/{userId}/quota` with `SetQuotaRequest` | Unknown | Is `reason` required? Q7. |

Detail page:

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Name, status, email, sign-up, created, last login | Profile header | `GET /api/admin/users/{userId}` | OK | |
| Chatbots used / limit | "Chatbots" usage card | `quota.botCount`, `quota.maxBots` | OK | |
| Compared with the default quota | Usage card notes | `GET /api/admin/settings/default-quota` | Hybrid, one call | |
| Storage used / limit | "Storage" usage card | `quota.storageUsedBytes`, `quota.maxStorageBytes` | OK | |
| Messages this month | "Messages this month" card | none | Missing | Same request as the list (7.4). |
| Chatbots owned: name, status | "Chatbots" list | none | Missing | `GET /api/admin/chatbots` has no `ownerId` filter (7.2). |
| Channels of each chatbot | "Chatbots" list subtitle | none | Missing | `GET /api/chatbots/{id}/channels` is for the owner only. Add `channels` to the admin chatbot summary (7.2). |
| Messages this month for each chatbot | "Chatbots" list | `GET /api/analytics/chatbots/{chatbotId}/overview`? | Unknown | Is an admin allowed to call it for another owner's chatbot? Q12. |
| Active sessions: device, location, last seen | "Active sessions" list, and Force logout is off when there are none | none | Missing | New endpoint (7.1). |

### 2.4 Moderation (`/admin/moderation` and `/admin/moderation/[chatbotId]`)

List page:

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Open reports | "Open reports" card | `cards` → `openReports` | OK | |
| Reported chatbots | "Reported chatbots" card | none | Missing | Comes from the new reported-chatbots list as `totalItems` (7.3). |
| Disabled chatbots (whole platform) | "Disabled chatbots" card | `GET /api/admin/chatbots?status=DISABLED&size=1` → `totalItems` | Hybrid, one call | |
| Chatbots with open reports: name, status, open reports, last report | Table | none | Missing | Today this would mean reading every open report and grouping them in the frontend. That does not scale. New endpoint (7.3). |
| Sort by most or fewest reports | "Sort" menu | none | Missing | Part of the new endpoint. |
| Status filter (ACTIVE, PAUSED, DISABLED) | "Status" menu | none | Missing | Part of the new endpoint. |
| Channels of each chatbot | Table "Chatbot" | none | Missing | Add `channels` to the admin chatbot data (7.2). |
| Owner name and email | Table "Owner" | `GET /api/admin/users/{ownerId}` for each row | Hybrid, per row | Request: add `ownerName`, `ownerEmail` (7.3). |
| Re-enable (reason required) | Table action, for DISABLED rows | `POST /api/admin/chatbots/{id}/reenable` | OK | DISABLED → PAUSED. |

Review page:

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Chatbot name, status, channels, owner | Header | none | Missing | No admin "get one chatbot". `GET /api/chatbots/{id}` is owner only. New endpoint (7.2). |
| Open reports and last report date | Header line | `GET /api/admin/moderation/reports?chatbotId=&status=OPEN` → `totalItems`, newest `createdAt` | OK | The guide says the gateway returns `404` here. Q11. |
| Reason, channel, date, question, answer, comment | Report cards | same → `type`, `channelType`, `createdAt`, `question`, `answer`, `comment` | OK | Same `404` note. |
| Source documents: name, file type, page | "Documents used as sources" | `ReportResponse.sources` | Unknown | `sources` is a free JSON node. Its shape is not given. Q10. |
| How many reports cite each source | Sources list | worked out from `sources` | Unknown | The frontend can count, once the shape is known. |
| Is the owner suspended | "Suspend user" / "Reactivate user" button | `GET /api/admin/users/{ownerId}` → `status` | Hybrid, one call | |
| Suspend or reactivate the owner (reason required) | Header button | `POST /api/admin/users/{userId}/suspend`, `.../reactivate` | OK | |
| Force disable (reason required, only ACTIVE or PAUSED) | Header button | `POST /api/admin/chatbots/{id}/disable` | OK | The API also takes PENDING. The rule says to hide the button for PENDING. Q9. |
| Re-enable (reason required) | Header button | `POST /api/admin/chatbots/{id}/reenable` | OK | |

### 2.5 Appeals (`/admin/appeals` and `/admin/appeals/[appealId]`)

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Pending appeals | "Pending" card | `cards` → `pendingAppeals` | OK | |
| Approved and rejected this month | "Approved" and "Rejected" cards | none | Missing | The list has no date filter. Add `decidedFrom`/`decidedTo` (7.2). |
| Chatbot name, message, submitted, status | Table | `GET /api/admin/appeals` → `chatbotName`, `message`, `createdAt`, `status` | OK | |
| Reference, e.g. "#APL-1042" | Table and drawer | none | Missing | Add `reference`, or the UI drops it (Nice to have). |
| Owner name and email | Table "Owner", drawer | `GET /api/admin/users/{ownerId}` for each row | Hybrid, per row | Request: add `ownerName`, `ownerEmail` (7.2). |
| Status filter | "Status" menu | `status` query param | OK | |
| Paging | Table pages | `page`, `size` | OK | |
| Chatbot status | Drawer | none | Missing | Add `chatbotStatus` (7.2). |
| Why the chatbot was disabled | Drawer "Disable reason" | none | Missing | Add `chatbotDisabledReason` (7.2). |
| Submitted date and time | Drawer | `createdAt` | OK | The API gives UTC. The frontend shows it in the admin's time zone, as the audit log does. |
| Who decided | Drawer "Decision · by" | `GET /api/admin/users/{decidedBy}` for each decided row | Hybrid, per row | Request: add `decidedByName` (7.2). |
| Decision date and note | Drawer | `decidedAt`, `decisionReason` | OK | |
| Approve (the rule says the reason is optional) | Decision pop-up | `POST /api/admin/appeals/{id}/approve` with `AdminReasonRequest` | Unknown | Swagger lists `REASON_REQUIRED` for approve. Q8. |
| Reject (reason required, max 500) | Decision pop-up | `POST /api/admin/appeals/{id}/reject` | OK | |
| Open one appeal by link | `/admin/appeals/[appealId]` | none | Missing | No `GET /api/admin/appeals/{id}` (7.2). |
| After approval the chatbot shows PAUSED | Table and drawer | approve response, plus the product rule | OK | |

### 2.6 Audit log (`/admin/audit-log`)

The log list is already connected.

| Need | UI element | Endpoint(s) | Status | Note |
|---|---|---|---|---|
| Date, admin, action, target, reason | Log table | `GET /api/admin/audit-logs` | OK | |
| Full details | Drawer | `details` | OK | |
| Admin, action, target and date filters | Filter menus | `adminId`, `action`, `targetType`, `from`, `to` | OK | |
| List of admins for the filter | "Admin" menu | `GET /api/admin/users?role=ADMIN&size=100` | Hybrid, one call | |
| Paging | Table pages | `page`, `size` | OK | |
| Live sessions | Sessions card | none | Missing | Same as overview (7.4). |
| Messages per channel | Channel activity card | none | Missing | Same as overview (7.4). |
| LLM health | LLM status card | none | Missing | Same as overview (7.5). |
| Default and fallback model names | LLM status card | `GET /api/admin/models` | Hybrid, one call | |
| Switch system fallback | LLM status card button | `POST /api/admin/models/{id}/fallback` | OK | |

## 3. Backend requests (still missing or changed, re-check 2026-11-06)

Only what is still open after the re-check. The full first list is kept in section 7.

"Needed" means the screen cannot work without it. "Nice to have" means it works now, but with extra calls or less detail.

### 3.1 chatbot service

**`POST /api/admin/appeals/{id}/approve`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| change type | request body `AdminReasonRequest` → `OptionalReasonRequest` (`reason?: string`, max 500), and drop `400 REASON_REQUIRED` | Appeals, Approve pop-up | Product rule: the reason is optional for approve. Today an approve with no reason fails. | Needed |

### 3.2 chat service

**`GET /api/admin/moderation/chatbots`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add query parameter | `status: ACTIVE \| PAUSED \| DISABLED` | Moderation, "Status" menu | The frontend cannot filter one page of a paged list. | Needed |

**`ReportResponse.sources[]`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `documentType: PDF \| DOCX \| TXT \| MD \| XLSX \| WEB` | Moderation review, file-type badge of each source | The badge shows "XXX" now. | Nice to have |

**`GET /api/admin/chat/sessions/live`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `peak: { sessions: integer, at: date-time }` (today) | Sessions card, "Peak today" | Shows "XXX" now. The backend said it is not planned; the team decides whether to remove it. | Nice to have |
| new endpoint or field | `byHour: [{ hour: date-time, sessions: integer }]` | Sessions card chart | Same | Nice to have |

### 3.3 analytics-notification service

**All endpoints that count by day: `cards`, `trends`, `channels`, `top-users`, `users`, `chatbots`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add query parameter | `timezone: string` (IANA, for example `Asia/Phnom_Penh`), optional, UTC when left out | Overview, Analytics, Users, audit log monitoring cards | Days follow the admin's time zone, without the "(UTC)" label. | Nice to have |

**`GET /api/admin/analytics/trends`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `points[].chatbotsCreated: integer` | Analytics donut, "+N created in the period" | `chatbots` is a running total, so the number created cannot be worked out when bots are deleted. | Needed |
| document | the keys of `messagesByChannel` and `cards.chatbots.byStatus` | Analytics messages chart and donut | The keys are not listed in Swagger (Q-R2). | Nice to have |

**`GET /api/admin/analytics/llm-health`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `modelsLoaded: integer` | LLM card, "N models loaded" | Shows "XXX" now (Q-R6). | Nice to have |
| add field | `models: [{ modelId: uuid, status: OPERATIONAL \| DEGRADED \| DOWN, avgLatencyMs: integer \| null }]` | LLM card, latency and status per model | Shows "XXX" now. The backend said it is not planned; the team decides whether to remove it. | Nice to have |

### 3.4 account service

Nothing is still open. The sessions list has no device or location; those show "XXX" until the team decides to remove them.

## 4. What the frontend solves itself (no backend change)

- **Percent changes:** today vs yesterday, and this month vs last month, from `cards`.
- **Period before** on the active users chart: a second `trends` call.
- **Status counts:** `size=1` list calls, reading `totalItems`. Users cards (total, active, unverified, suspended), disabled chatbots, and the chatbot donut groups (until `byStatus` exists).
- **Names by ID:**
  - Model names and default, fallback and embedding roles: `GET /api/admin/models`, loaded once.
  - Owner, admin and top user names: `GET /api/admin/users/{userId}`, per row until the fields in 7.2–7.4 exist.
  - The admin filter list: `GET /api/admin/users?role=ADMIN`.
- **Default quota note** on the user detail: `GET /api/admin/settings/default-quota`, loaded once.
- **Sums and counts:**
  - Tokens per model: the sum of `points[].tokens`.
  - Open reports and the last report date for one chatbot: `totalItems` and the newest `createdAt`.
  - "Cited in N reports" for each source, once the `sources` shape is known.
- **Display only:**
  - Dates and times in the admin's own time zone.
  - Paging the top users table.
  - The weekly change sentence on the channel card.
  - "Platform" and "Unknown" labels in the audit log.
  - Hiding "Disable" for DRAFT and PENDING, and showing the chatbot as PAUSED after an approval.

## 5. Remove from UI

| Screen | UI element | Why |
|---|---|---|
| Platform analytics | "Archived" group in the Chatbots donut (mock `chatbots.groups`) | The chatbot statuses are DRAFT, PENDING, ACTIVE, PAUSED and DISABLED. There is no ARCHIVED. Show the real statuses instead. |

## 6. Questions for the backend

1. `cards.users.active`: what period is it (30 days?), and what makes a user active (signed in, or sent a message)? Do `registered`, `active` and `unverified` count admins too?
2. `cards.chatbots.published`: ACTIVE only, or ACTIVE + PAUSED? The same question for `trends.points[].publishedChatbots`.
3. `trends` points:
   - `activeUsers`: what does active mean, and is a user counted once per point?
   - `chatbots`: is it the total at the end of the point, or the number created in it?
   - `storageUsedBytes`: is it the total at the end of the point, or the amount added?
4. `top-users`: what are the largest and the default `limit`? Is it sorted by `tokens`, highest first? Is `tokens` input + output?
5. `token-usage/models`: does it include embedding models? Are document indexing tokens counted, or only chat?
6. `AdminUserResponse.signupMethod`: what are the values (`EMAIL`, `GOOGLE`, `GITHUB`)?
7. `POST /api/admin/users/{userId}/logout` and `PUT /api/admin/users/{userId}/quota` take a `reason`. Is it required? The UI does not ask for one, and the product rules do not require it for these actions.
8. `POST /api/admin/appeals/{id}/approve` lists `REASON_REQUIRED`. The product rule says the reason is **not** required for approve. Which is correct?
9. `POST /api/admin/chatbots/{id}/disable` accepts PENDING. The product rule says disable is only for ACTIVE or PAUSED. Should the API refuse PENDING?
10. `ReportResponse.sources`: what is its JSON shape?
11. The guide says the gateway returns `404` for `/api/admin/moderation/reports` and `/{reportId}`. Is that still true?
12. Can an admin call `/api/analytics/chatbots/{chatbotId}/...` for any chatbot, or only the owner?
13. Sessions: can Keycloak give a device name and a location, or only the IP address, start time and last access time?
14. Which service will own LLM health (server status, per-model latency)?
15. The analytics `from`, `to` and `date` values are plain dates. In which time zone does a day start ("today", "this month")? The admin's, or UTC?

## 7. Backend requests (first check, kept for history)

"Needed" means the screen cannot work without it. "Nice to have" means it works now, but with extra calls or less detail.

### 7.1 account service

**`GET /api/admin/users`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add query parameter | `signupMethod: EMAIL \| GOOGLE \| GITHUB` | Users, "Sign-up" filter | The filter cannot work on one page of the list. | Needed |
| add query parameter | `overQuota: boolean` (at or over the bot or storage limit) | Users, "Over quota" chip | Same. | Needed |
| add query parameter | `lastLoginBefore: date-time` (users who never signed in should match too) | Users, "Inactive 30+ days" chip | Same. | Needed |

**New endpoint: `GET /api/admin/users/{userId}/sessions`**

- Needed for: User detail, "Active sessions" list. It also turns "Force logout" off when there are no sessions.
- Suggested response: `[{ sessionId: string, device: string, ipAddress: string, location: string | null, startedAt: date-time, lastSeenAt: date-time }]`
- Priority: Needed. See Q13 on what Keycloak can give.

### 7.2 chatbot service

**`GET /api/admin/chatbots`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add query parameter | `ownerId: uuid` | User detail, "Chatbots" list | Lists one user's chatbots. | Needed |
| add field | `channels: (PUBLIC_LINK \| WIDGET \| TELEGRAM)[]` (enabled channels) on `AdminChatbotSummaryResponse` | User detail list subtitle; Moderation table | The admin cannot read a chatbot's channels today. | Needed |

**New endpoint: `GET /api/admin/chatbots/{id}`**

- Needed for: the Moderation review page header, and the Appeals drawer as another way to get the status and disable reason.
- Suggested response: `AdminChatbotSummaryResponse` fields plus `channels`. That is `id, ownerId, name, status, channels, messageCount, readyDocumentCount, disabledReason, disabledAt, createdAt, updatedAt`.
- Errors: `404 CHATBOT_NOT_FOUND`.
- Priority: Needed.

**`GET /api/admin/appeals`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `chatbotStatus: DRAFT \| PENDING \| ACTIVE \| PAUSED \| DISABLED` | Appeals drawer | Not in the response, and there is no admin "get chatbot". | Needed |
| add field | `chatbotDisabledReason: string` | Appeals drawer "Disable reason" | Same. | Needed |
| add query parameter | `decidedFrom: date-time`, `decidedTo: date-time` (from inclusive, to exclusive) | Appeals "Approved" / "Rejected this month" cards | Counts by decision date. | Needed |
| add field | `ownerName: string`, `ownerEmail: string` | Appeals table "Owner" | Saves one users call per row (as the audit log already does). | Nice to have |
| add field | `decidedByName: string` | Appeals drawer "Decision · by" | Saves one users call per decided row. | Nice to have |
| add field | `reference: string`, e.g. `APL-1042` | Appeals table and drawer | Short ID for the admin and the owner to quote. | Nice to have |

**New endpoint: `GET /api/admin/appeals/{id}`**

- Needed for: `/admin/appeals/[appealId]`, a link to one appeal.
- Suggested response: the same fields as `AdminAppealSummaryResponse`, plus the new fields above.
- Errors: `404 APPEAL_NOT_FOUND`.
- Priority: Needed.

### 7.3 chat service

**`GET /api/admin/moderation/reports` and `GET /api/admin/moderation/reports/{reportId}`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| gateway route | Route both paths in the gateway | Moderation review page | The guide says the gateway returns `404`, but Swagger has them. | Needed |
| change type | `sources: JsonNode` → `sources: [{ documentId: uuid, documentName: string, documentType: PDF \| DOCX \| TXT \| MD \| XLSX \| WEB, page: integer \| null }]` | Review page, "Documents used as sources" | The frontend cannot read a JSON node whose shape is not given. | Needed |

**New endpoint: `GET /api/admin/moderation/chatbots`**

- Needed for: the Moderation table and the "Reported chatbots" card. It can also give the overview's "across N chatbots".
- Query parameters: `status?: ACTIVE | PAUSED | DISABLED`, `sort?: openReports,desc | openReports,asc | lastReportAt,desc`, `page`, `size`.
- Suggested response, paged as `{ items, page, size, totalItems }`: `chatbotId, chatbotName, chatbotStatus, channels, ownerId, ownerName, ownerEmail, openReports: integer, lastReportAt: date-time`.
- `totalItems` with no status filter = the "Reported chatbots" count (chatbots with at least one OPEN report).
- Priority: Needed. `ownerName` and `ownerEmail` alone are Nice to have, because the frontend can load each owner.

### 7.4 analytics-notification service

**`GET /api/admin/analytics/cards`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `openReportChatbots: integer` | Overview "Open reports" note | No other source today. Not needed if the new moderation list in 7.3 is built. | Needed (one of the two) |
| add field | `chatbots.byStatus: { DRAFT, PENDING, ACTIVE, PAUSED, DISABLED: integer }` | Analytics chatbots donut | Replaces 5 list calls. | Nice to have |

**`GET /api/admin/analytics/trends`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `points[].messagesByChannel: { PLAYGROUND, PUBLIC_LINK, WIDGET, TELEGRAM: integer }` | Analytics messages chart | The chart is split by channel. Playground counts as its own channel. | Needed |
| add field | `points[].chatbotsCreated: integer` (only if `chatbots` is not that already, Q3) | Analytics donut, "created in the period" | | Needed |

**`GET /api/admin/analytics/top-users`**

| Change | Name and type | Screen and UI element | Why | Priority |
|---|---|---|---|---|
| add field | `users[].inputTokens: integer`, `users[].outputTokens: integer` | Top users "Input", "Output" | Only the total is given. Without this the two columns are removed. | Needed |
| add field | `users[].fullName: string`, `users[].email: string`, `users[].botCount: integer` | Top users "User", "Chatbots" | Saves one users call per row. | Nice to have |

**New endpoint: `GET /api/admin/analytics/channels`**

- Needed for: the Channel activity card on the overview and the audit log, with messages today per channel and the weekly change.
- Query parameters: `from: date`, `to: date`.
- Suggested response: `{ from, to, channels: [{ channel: PLAYGROUND | PUBLIC_LINK | WIDGET | TELEGRAM, messages: integer }] }`. The platform-wide version of `/api/analytics/chatbots/{id}/channels`.
- Priority: Needed.

**New endpoint: `GET /api/admin/analytics/sessions`**

- Needed for: the Sessions card on the overview and the audit log.
- Query parameters: `date?: date` (default today).
- Suggested response: `{ now: integer, peak: { sessions: integer, at: date-time }, byHour: [{ hour: date-time, sessions: integer }] }`.
- Priority: Needed. Q15: whose time zone is "today"?

**New endpoint: `GET /api/admin/analytics/users`**

- Needed for: Users table "Msgs / mo" and the User detail "Messages this month" card.
- Query parameters: `userIds: uuid[]` (up to the page size), `from: date`, `to: date`.
- Suggested response: `{ from, to, users: [{ userId, messages: integer, tokens: integer }] }`.
- Priority: Needed.

**New endpoint (or admin access): messages per chatbot of one owner**

- Needed for: the User detail "Chatbots" list, "N msgs" per chatbot.
- Option A: let admins call `GET /api/analytics/chatbots/{chatbotId}/overview` (Q12).
- Option B: `GET /api/admin/analytics/chatbots?ownerId=&from=&to=` → `{ chatbots: [{ chatbotId, messages }] }`.
- Priority: Needed.

### 7.5 Service not clear: LLM health

**New endpoint, for example `GET /api/admin/monitoring/llm`**

- Needed for: the LLM status card on the overview and the audit log.
- Suggested response: `{ server: string, status: HEALTHY | DEGRADED | DOWN, modelsLoaded: integer, models: [{ modelId: uuid, modelKey: string, status: OPERATIONAL | DEGRADED, avgLatencyMs: integer | null, note: string | null }] }`.
- Priority: Needed. Q14: which service owns this? The browser never calls the AI engine directly, so it must go through the gateway.
