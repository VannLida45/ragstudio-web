# Frontend API Guide

How the web UI gets data from the backend. All requests go through one API gateway.

## 1. Base URL

| Environment | `API_BASE_URL` | Status |
|---|---|---|
| Dev | `https://api-devlop.ragstudio-kshrd.site` | Use this one |
| Prod | `https://api-prod.ragstudio-kshrd.site` | Not ready for testing yet |

Add it to `.env.local`, then restart `npm run dev`:

```bash
API_BASE_URL=https://api-devlop.ragstudio-kshrd.site
```

Do not add `NEXT_PUBLIC_`. Only the Next.js server should call the API.

## 2. How a URL is built

**Full URL = base URL + path**

```text
https://api-devlop.ragstudio-kshrd.site  +  /api/account/me
= https://api-devlop.ragstudio-kshrd.site/api/account/me
```

Replace `{id}` and other values in `{ }` with real IDs.

## 3. Who can call what

| Path starts with | Needs |
|---|---|
| `/api/...` | Signed-in user: send `Authorization: Bearer <access token>` |
| `/api/admin/...` | Signed-in user with the `ADMIN` role |
| `/public/...` | No sign-in |

Without a valid token, the API returns `401`.

## 4. How to fetch

Use the client in `src/lib/api.ts`. It adds the base URL and the token, so you only pass the path. Only files in `src/services/` use it. Actions, pages and route handlers call a service instead.

**Get data**

```ts
const me = await api.get<AccountResponse>("/api/account/me");

// With query parameters. Empty values are skipped.
const trends = await api.get<Trends>(`/api/analytics/chatbots/${id}/trends`, {
  params: { from: "2026-11-01", to: "2026-11-05" },
});
```

**Send data**

Pass the body as a normal object. The client turns it into JSON.

```ts
// In a service
export function createChatbot(name: string) {
  return api.post<Chatbot>("/api/chatbots", { name });
}
```

The other verbs work the same way, also in a service:

```ts
await api.put<Chatbot>(`/api/chatbots/${id}`, { name, description });
await api.patch(`/api/account/me`, { fullName });
await api.delete(`/api/chatbots/${id}`, { confirmName });
```

**Upload a file**

Pass `FormData` to a service function, and call it from a route handler (see section 7).

```ts
// In a service
export function uploadDocument(id: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return api.post(`/api/knowledge/chatbots/${id}/documents`, form);
}
```

**Handle errors**

A failed call throws an `ApiError` with `errorCode` and `status`. If the API cannot be reached, `errorCode` is `NETWORK_ERROR`.

Next.js hides the message of an error thrown in a server action in production, so catch it in the action and return the code:

```ts
// In an action
try {
  return { data: await createChatbot(name) };
} catch (error) {
  if (error instanceof ApiError) return { errorCode: error.errorCode };
  throw error;
}
```

The client only works on the server, so do not import it from a `"use client"` file.

The token comes from Keycloak. Save it at sign-in in the `jwt` callback in `src/auth.ts`. Do not put it in the `session` callback, because that sends it to the browser.

### Where the code goes

The browser never calls the backend. It always goes through the Next.js server:

```text
Read:  page.tsx        ->  src/services/<name>.service.ts                                  ->  src/lib/api.ts  ->  backend API
Save:  button or form  ->  src/actions/<name>.action.ts  ->  src/services/<name>.service.ts  ->  src/lib/api.ts  ->  backend API
```

| File | What goes in it |
|---|---|
| `src/lib/api.ts` | The shared client. Already done, so do not copy it |
| `src/services/<name>.service.ts` | Every API call, one function for each endpoint and every HTTP verb. The only files that use `src/lib/api.ts` |
| `src/actions/<name>.action.ts` | Server actions for forms and buttons. They call a service, catch the error and call `revalidatePath`. Never `api` directly |
| `src/features/<domain>/types.ts` | The shape of the JSON, taken from Swagger |
| `src/features/<domain>/hooks.ts` | TanStack Query hooks, only for live client data |
| `src/features/<domain>/components/` | The screens |
| `src/app/.../page.tsx` | The page. It loads the data and passes it to a screen |
| `src/app/api/<domain>/.../route.ts` | Our own route, only for hooks, uploads and streaming |
| `src/constants/<domain>.ts` | Fixed text, including the message for each `errorCode` |

Name the files with one word for the backend area, such as `chatbot.service.ts` and `document.action.ts`. Older screens still have `features/<domain>/api.ts` and `actions.ts`. Move that code here when you connect the screen.

The examples below use chatbots. Check the real field names in Swagger.

**1. Describe the JSON** in `src/features/chatbots/types.ts`:

```ts
export type Chatbot = { id: string; name: string; status: string };
export type ChatbotPage = {
  items: Chatbot[];
  page: number;
  size: number;
  totalItems: number;
};
```

**2. Add the API calls** in `src/services/chatbot.service.ts`. Put reads and saves here:

```ts
import { api } from "@/lib/api";
import type { Chatbot, ChatbotPage } from "@/features/chatbots/types";

export function getChatbots() {
  return api.get<ChatbotPage>("/api/chatbots");
}

export function createChatbot(name: string) {
  return api.post<Chatbot>("/api/chatbots", { name });
}
```

**3. Load it in the page**, in `src/app/(user)/chatbots/page.tsx`. Use this for data that loads once when the page opens:

```tsx
import { getChatbots } from "@/services/chatbot.service";
import { ChatbotList } from "@/features/chatbots/components/chatbot-list";

export default async function ChatbotsPage() {
  const { items } = await getChatbots();
  return <ChatbotList chatbots={items} />;
}
```

**4. Save with a server action** in `src/actions/chatbot.action.ts`. It calls the service, never `api`, then refreshes the page that shows the data. Only refresh after the save worked:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { createChatbot } from "@/services/chatbot.service";

export async function createChatbotAction(name: string) {
  try {
    const data = await createChatbot(name);
    revalidatePath("/chatbots");
    return { data };
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}
```

**5. Use TanStack Query only for live client data**, such as document status, search or filters. A hook runs in the browser, so it cannot use `src/lib/api.ts`. It needs two files.

First, our own route on the server, in `src/app/api/chatbots/route.ts`:

```ts
import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { getChatbots } from "@/services/chatbot.service";

export async function GET() {
  try {
    return NextResponse.json(await getChatbots());
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    throw error;
  }
}
```

Then the hook in the browser, in `src/features/chatbots/hooks.ts`. Install `@tanstack/react-query` and add its provider the first time a screen needs this:

```ts
import { useQuery } from "@tanstack/react-query";
import type { ChatbotPage } from "./types";

export function useChatbots(initialData?: ChatbotPage) {
  return useQuery({
    queryKey: ["chatbots"],
    initialData,
    queryFn: async (): Promise<ChatbotPage> => {
      const response = await fetch("/api/chatbots");
      if (!response.ok) throw new Error(`HTTP_${response.status}`);
      return response.json();
    },
  });
}
```

Put admin routes under `/admin/...`, not `/api/admin/...`, because the route guard sends admins away from `/api/...`. Each route calls one known endpoint.

## 5. Endpoints

### Account

| Method | Path | What it does |
|---|---|---|
| GET | `/api/account/me` | Get my account (creates it on the first call) |
| PATCH | `/api/account/me` | Update my profile |
| DELETE | `/api/account/me` | Delete my account |
| POST | `/api/account/me/restore` | Restore my account |
| GET | `/api/account/me/avatar` | Get my profile photo |
| PUT | `/api/account/me/avatar` | Upload or change my profile photo |
| DELETE | `/api/account/me/avatar` | Remove my profile photo |

### Chatbots

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chatbots` | List my chatbots |
| POST | `/api/chatbots` | Create a chatbot |
| GET | `/api/chatbots/{id}` | Get a chatbot |
| PUT | `/api/chatbots/{id}` | Update name and description |
| DELETE | `/api/chatbots/{id}` | Delete a chatbot (body: `confirmName`) |
| POST | `/api/chatbots/{id}/publish` | Publish |
| POST | `/api/chatbots/{id}/pause` | Pause |
| POST | `/api/chatbots/{id}/resume` | Resume |
| GET | `/api/models` | List enabled models |

### Chatbot configuration

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chatbots/{id}/config` | Get the configuration |
| PUT | `/api/chatbots/{id}/config` | Replace the configuration |
| GET | `/api/chatbots/{id}/starter-questions` | List starter questions |
| POST | `/api/chatbots/{id}/starter-questions` | Add a starter question |
| PUT | `/api/chatbots/{id}/starter-questions/order` | Reorder starter questions |
| PUT | `/api/chatbots/{id}/starter-questions/{questionId}` | Edit a starter question |
| DELETE | `/api/chatbots/{id}/starter-questions/{questionId}` | Delete a starter question |

### Channels

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chatbots/{id}/channels` | Get all channels |
| POST | `/api/chatbots/{id}/channels/public-link` | Generate or regenerate the public link |
| PUT | `/api/chatbots/{id}/channels/public-link` | Enable or disable the public link |
| PUT | `/api/chatbots/{id}/channels/widget` | Save the website widget |
| POST | `/api/chatbots/{id}/channels/telegram` | Connect a Telegram bot |
| DELETE | `/api/chatbots/{id}/channels/telegram` | Disconnect the Telegram bot |

### Appeals

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chatbots/{id}/appeals` | List appeals of a chatbot |
| POST | `/api/chatbots/{id}/appeals` | Submit an appeal |

### Knowledge base


| Method | Path | What it does |
|---|---|---|
| GET | `/api/knowledge/chatbots/{chatbotId}/documents` | List documents |
| GET | `/api/knowledge/chatbots/{chatbotId}/documents/summary` | Document counts, storage and index size |
| POST | `/api/knowledge/chatbots/{chatbotId}/documents` | Upload a document (multipart, field: `file`) |
| PATCH | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}` | Rename a document |
| DELETE | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}` | Delete a document |
| PUT | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}/file` | Replace the file (multipart, field: `file`) |
| POST | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}/refresh` | Refresh a web page document |
| POST | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}/retry` | Retry processing |
| GET | `/api/knowledge/chatbots/{chatbotId}/documents/{documentId}/source-url?page=N` | A link that opens one document |
| POST | `/api/knowledge/chatbots/{chatbotId}/crawl-jobs` | Start crawling URLs |
| GET | `/api/knowledge/chatbots/{chatbotId}/crawl-jobs/{crawlJobId}` | Get a crawl job |
| POST | `/api/knowledge/chatbots/{chatbotId}/crawl-jobs/{crawlJobId}/import` | Import crawled pages |

`source-url` answers `{ "url": "...", "expiresAt": "..." }`. The link lives
about five minutes, so ask for it on the click that opens the document and
never keep it. `page` is the cited page of a PDF (1 or more); leave it out
when the citation has none, and never add `#page=` yourself — the link
already carries it. Errors: `400` (bad `page`), `401`, `403`
`NOT_CHATBOT_OWNER`, `404` `CHATBOT_NOT_FOUND` / `DOCUMENT_NOT_FOUND`.

### Playground and reports

| Method | Path | What it does |
|---|---|---|
| POST | `/api/chat/playground` | Ask a question (streaming answer) |
| GET | `/api/chat/reports` | List reports on my chatbots |
| GET | `/api/chat/reports/{reportId}` | Get a report |
| POST | `/api/chat/reports/{reportId}/resolve` | Resolve a report |
| POST | `/api/chat/reports/{reportId}/dismiss` | Dismiss a report |

### Guest chat (no sign-in)

| Method | Path | What it does |
|---|---|---|
| POST | `/public/chat/{publicToken}/sessions` | Open a guest session |
| POST | `/public/chat/{publicToken}/messages` | Ask a question (streaming answer) |
| POST | `/public/chat/{publicToken}/messages/{messageId}/feedback` | Rate an answer |
| POST | `/public/chat/{publicToken}/messages/{messageId}/reports` | Report an answer |
| GET | `/public/chat/{publicToken}/sources/{documentId}?page=N` | Open a cited document (redirects to the file) |

A guest never asks for that link: every citation carries it ready made, as
`url`. It needs no sign-in, it does not expire, and it answers with a `302`
to the file, so open it (a link, `window.open`, an iframe) and never `fetch`
it. `url` is only set when the chatbot shares **full documents**: it is null
for "Name only", and "Hidden" sends no citations at all. Visibility is
checked on every click, so a link stops working when the owner changes the
setting. Failures answer with a JSON page: `404 SOURCE_NOT_AVAILABLE` (no
longer full document), `404 DOCUMENT_NOT_FOUND`, `409 CHANNEL_UNAVAILABLE` /
`CHATBOT_UNAVAILABLE` / `CHATBOT_DISABLED` / `CHATBOT_PAUSED`,
`429 RATE_LIMITED`. Telegram has the same thing at
`/public/chat/telegram/{channelId}/sources/{documentId}`; the bot sends it
itself, so there is nothing to build there.

**A citation** (in the `done` event of both chat endpoints) carries
`markerNo`, `documentName`, `locationLabel` and `location`, plus `url` for a
guest, or `documentId`, `snippet` and `chunkId` in the Playground. `location`
says where the passage sits, and only the fields that apply are set:

```json
{ "pageNumber": 3, "sectionTitle": null, "sheetName": null,
  "rowStart": null, "rowEnd": null, "lineStart": null, "lineEnd": null,
  "sourceUrl": null }
```

PDF gives `pageNumber`, DOCX and MD a `sectionTitle`, XLSX `sheetName` with
`rowStart`/`rowEnd`, TXT `lineStart`/`lineEnd`, and a scraped page its own
`sourceUrl`. Only PDFs jump to the passage by themselves.

### Analytics

| Method | Path | What it does |
|---|---|---|
| GET | `/api/analytics/chatbots/{chatbotId}/overview` | Overview numbers |
| GET | `/api/analytics/chatbots/{chatbotId}/trends?from=&to=` | Trends by date |
| GET | `/api/analytics/chatbots/{chatbotId}/channels?from=&to=` | Numbers by channel |
| GET | `/api/analytics/chatbots/{chatbotId}/active-sessions` | Sessions chatting now: `{ activeSessions, windowMinutes, asOf }` |
| GET | `/api/analytics/active-sessions` | Same, for all my chatbots |
| GET | `/api/analytics/chatbots/{chatbotId}/questions/unanswered` | Unanswered questions |
| GET | `/api/analytics/chatbots/{chatbotId}/questions/most-asked` | Most-asked questions |

Dates use the format `2026-11-05`.

### Notifications

| Method | Path | What it does |
|---|---|---|
| POST | `/api/notifications/devices` | Register a device for push |
| DELETE | `/api/notifications/devices` | Remove a device |
| GET | `/api/notifications/preferences` | Get my alert settings |
| PUT | `/api/notifications/preferences/{alertType}` | Turn an alert on or off |

### Admin: users and settings

| Method | Path | What it does |
|---|---|---|
| GET | `/api/admin/users` | List users |
| GET | `/api/admin/users/{userId}` | Get a user |
| GET | `/api/admin/users/{userId}/sessions` | List a user's sessions (IP, start, last seen, clients) |
| POST | `/api/admin/users/{userId}/suspend` | Suspend a user |
| POST | `/api/admin/users/{userId}/reactivate` | Reactivate a user |
| POST | `/api/admin/users/{userId}/logout` | Log a user out |
| POST | `/api/admin/users/{userId}/reset-mfa` | Reset a user's MFA |
| PUT | `/api/admin/users/{userId}/quota` | Set a user's quota |
| GET | `/api/admin/settings/default-quota` | Get the default quota |
| PUT | `/api/admin/settings/default-quota` | Set the default quota |
| GET | `/api/admin/audit-logs` | Search the audit log |

`GET /api/admin/users` also takes `role` (USER, ADMIN), `status`, `search`, `signupMethod`, `overQuota`, `lastLoginBefore` and `ids` (comma-separated, up to 100), so a page of names is one call.

### Admin: chatbots and appeals

| Method | Path | What it does |
|---|---|---|
| GET | `/api/admin/chatbots` | List all chatbots (filters: `status`, `ownerId`, `ids`) |
| GET | `/api/admin/chatbots/{id}` | Get one chatbot |
| POST | `/api/admin/chatbots/{id}/disable` | Force-disable a chatbot |
| POST | `/api/admin/chatbots/{id}/reenable` | Re-enable a chatbot |
| GET | `/api/admin/appeals` | List appeals |
| GET | `/api/admin/appeals/{id}` | Get one appeal |
| POST | `/api/admin/appeals/{id}/approve` | Approve an appeal (the reason is optional) |
| POST | `/api/admin/appeals/{id}/reject` | Reject an appeal |

### Admin: models

| Method | Path | What it does |
|---|---|---|
| GET | `/api/admin/models` | List all models |
| POST | `/api/admin/models` | Add a model |
| PUT | `/api/admin/models/{id}` | Edit a model |
| DELETE | `/api/admin/models/{id}` | Remove a model |
| POST | `/api/admin/models/{id}/enable` | Enable a model |
| POST | `/api/admin/models/{id}/disable` | Disable a model |
| POST | `/api/admin/models/{id}/default` | Make a model the default of its type |
| POST | `/api/admin/models/{id}/fallback` | Make a model the system fallback |
| DELETE | `/api/admin/models/{id}/fallback` | Remove the system fallback |

### Admin: analytics and reports

| Method | Path | What it does |
|---|---|---|
| GET | `/api/admin/analytics/cards` | Summary cards |
| GET | `/api/admin/analytics/trends` | Trends |
| GET | `/api/admin/analytics/token-usage/models` | Token usage by model |
| GET | `/api/admin/analytics/top-users` | Top users |
| GET | `/api/admin/analytics/channels?from=&to=` | Messages per channel, whole platform |
| GET | `/api/admin/analytics/users?userIds=&from=&to=` | Messages and tokens per user |
| GET | `/api/admin/analytics/chatbots?ownerId=&from=&to=` | Messages per chatbot of one owner |
| GET | `/api/admin/analytics/llm-health` | LLM server status (`server`, `status`, `checkedAt`, `modelsLoaded`), and per chat model `models[]` (`modelId`, `modelKey`, `status` OPERATIONAL | DEGRADED | DOWN, `avgLatencyMs` over the last 5 min, null with no calls). DEGRADED = avg over 8 s or over 5% errors |
| GET | `/api/admin/chat/sessions/live` | Guest sessions open now (`now`), today's `peak { sessions, at }` and `byHour [{ hour, sessions }]` (UTC hours from 00:00 today) |
| GET | `/api/admin/moderation/chatbots` | Reported chatbots (filters: `chatbotStatus`, `status` = report status, `sort`) |
| GET | `/api/admin/moderation/reports` | List all reports |
| GET | `/api/admin/moderation/reports/{reportId}` | Get a report |

**Longest range.** Calls with `granularity` accept at most DAY 92 days, WEEK 371 days, MONTH 731 days (`400 INVALID_RANGE` above that). Calls without `granularity` keep 92 days. `trends` points also have `chatbotsCreated`.

Analytics days are UTC. On `moderation/chatbots`, `status` is the **report** status (OPEN by default), and `chatbotStatus` is the chatbot's.

## 6. Request and response details

Swagger shows the fields, query parameters and responses for each endpoint (dev only):

| Service | Swagger |
|---|---|
| Account and admin users | https://docs-account-devlop.ragstudio-kshrd.site/swagger-ui.html |
| Chatbots, channels, models, appeals | https://docs-chatbot-devlop.ragstudio-kshrd.site/swagger-ui.html |
| Knowledge base | https://docs-knowledge-devlop.ragstudio-kshrd.site/swagger-ui.html |
| Playground, guest chat, reports | https://docs-chat-devlop.ragstudio-kshrd.site/swagger-ui.html |
| Analytics, notifications | https://docs-analytics-notification-devlop.ragstudio-kshrd.site/swagger-ui.html |

**Lists** return this shape:

```json
{ "items": [], "page": 0, "size": 20, "totalItems": 0 }
```

**Errors** include an `errorCode`, such as `CHATBOT_NOT_FOUND`.

## 7. Good to know

- **Streaming chat:** use a route handler, not a server action, for `/api/chat/playground` and `/public/chat/.../messages`. Put the `streamPost` call in a service, and call that service from the route handler. Stream events are `token`, `done` and `error`.
- **Uploads:** files can be up to 20 MB. Server actions accept 1 MB by default, so use a route handler. Do not send the JSON `Content-Type` header, because `fetch` must set the multipart one.
- **Token expiry:** access tokens expire, so the `jwt` callback must also refresh them. Until then, an expired token returns `401` until the user signs in again.
- **Guest limits:** 30 requests a minute per IP and 10 questions a minute per session. Through the Next.js server, guests may all count as one IP, so test this before release.
- **Do not call:** `/internal/...`, `/actuator/...`, `/telegram/webhook/...` or the AI service. The backend handles these itself.
- **Opening a document does not work yet (dev, 15 Nov 2026).** Both source links above answer, but they point at the file store on a private address (`http://172.31.…:9000`), which answers neither the browser nor our own server. So no PDF, DOCX, TXT or XLSX can be shown or downloaded until the backend makes that host reachable, or serves the bytes itself. The screens are wired for it and say so meanwhile.
- **A guest answer carries `citations` only**, never `retrievedChunks`, so a chatbot whose answer has no `[n]` markers shows no sources on the public link while the Playground shows them. Waiting on the backend.
- **`GuestSessionResponse` has no `sourceVisibility`**, so a guest page cannot tell "Full document" from "Name only". Waiting on the backend; the frontend already reads the field.
- **A widget sends the website it sits on.** Every `/public/chat/{token}/...` POST takes an optional `Origin` header, and for a widget token the API matches it against the chatbot's allowed domains: a match is `200`, anything else (**including no `Origin` at all**) is `403 ORIGIN_NOT_ALLOWED`. Only the browser knows that address, so the guest page reads it (`features/guest-chat/embedder.ts`) and sends it to our route in `x-embed-origin`, and the route passes it on as `Origin`. The public link has no domain list and needs none of this. A widget opened directly in a tab, rather than embedded, therefore cannot chat — that is the API's rule, not ours.
- **`localhost:<port>` is not accepted as an allowed domain**: `PUT /api/chatbots/{id}/channels/widget` answers `400 ALLOWED_DOMAIN_INVALID`. A widget can only be tested on a real domain.
- **`WidgetResponse.snippet` points at `<gateway>/widget.js`, which is 404.** The gateway serves no such file (`/embed.js`, `/static/widget.js` and `/public/widget.js` are 404 too), and the page the script has to frame, `/w/<widgetKey>`, is a page of this app. This repo now serves that script itself at `public/widget.js`, and the Channels card builds the snippet from this app's origin. Use the API's `snippet` again once it points at the web app.
- **Tested so far:** only `GET /api/account/me` has been tested from the frontend with a real token. Check each other endpoint when you connect it.
