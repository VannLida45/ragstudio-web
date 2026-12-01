# Backend requests from the web team (2026-11-17)

What the web admin screens still need. Everything else we asked for is done, thank you (the embedding model in `llm-health` and the `timezone` parameter are connected).

## 1. Default storage quota: use decimal GB (5,000,000,000 bytes)

**Service:** account.

**Endpoints:** `GET` / `PUT /api/admin/settings/default-quota`, and the quota of existing users (`GET /api/admin/users`, `quota.maxStorageBytes`).

**Today:** the default storage quota is **5,368,709,120 bytes** (5 × 1024³, binary GB). The web shows storage in **decimal GB** (1 GB = 1,000,000,000 bytes), as the product spec says "5 GB", so this default shows as **"5.4 GB"**. When an admin sets a quota, the web also sends decimal bytes (for example 55.5 GB = 55,500,000,000).

**Please change:**

1. The default storage quota to **5,000,000,000** bytes (5 GB).
2. Every existing user whose `maxStorageBytes` is still the old default (5,368,709,120) to **5,000,000,000**. Users with a custom quota stay as they are.
3. The 80% warning and the "storage limit reached" check keep working on bytes, so nothing else changes.

**Priority:** Needed. Admins see "5.4 GB" where the product says 5 GB.

## 2. `GET /api/analytics/chatbots/{chatbotId}/questions/unanswered`: fill `channel` and `lastBotReply` on every item

**Service:** analytics-notification.

**Screen:** the "All unanswered questions" table on `/dashboard`, the "Last bot reply" and "Channel" columns.

**Today:** thank you for adding both fields. New questions have them, but some items still come back with `channel` and `lastBotReply` as null or missing. Those rows show "—". These look like questions saved before the fields were added.

**Please:**

- Fill both fields for the older questions too, from the saved chat messages: the bot's reply and the channel of the **last** time the question was asked.
- Keep them up to date: each time the question is asked again and not answered, set them to that newest ask.
- Tell us if a field can still be null after this (for example, when the message was deleted), so we know what the table should say.

**Priority:** Needed.
