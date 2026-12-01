# features/guest-chat

What a visitor sees: the **public link** page (`/c/[slug]`) and the **web
widget** page (`/w/[widgetKey]`, inside an iframe on a customer's website).
No sign in anywhere here.

**Connected to the API.**

| What | Endpoint |
| --- | --- |
| Open the chat | `POST /public/chat/{token}/sessions` |
| Ask a question | `POST /public/chat/{token}/messages`, streamed |
| Helpful / not helpful | `POST …/messages/{id}/feedback` |
| Report an answer | `POST …/messages/{id}/reports` |

The browser never calls the API: each page has its own routes under its own
path (`/c/<slug>/session`, `/c/<slug>/messages`, …), which forward to the
guest endpoints. `routes.ts` holds what they do, so the link and the widget
share one implementation. The reader for the stream is `src/lib/sse.ts`,
shared with the Playground.

## Opening the chat

It happens in the browser, on mount, not during the server render: a page
prefetch would otherwise start a session for a visitor who never arrived. The
answer carries a `guestId`, kept in `localStorage`, and sent again next time so
the backend sees one returning visitor.

A `409` decides what the page shows instead of the chat:

| Code | Screen |
| --- | --- |
| `CHATBOT_PAUSED` | "This assistant is temporarily unavailable" |
| `CHATBOT_DISABLED` | "This chatbot has been disabled" |
| `CHANNEL_UNAVAILABLE` | the link or widget is switched off |
| anything else | "This chatbot is no longer available" |

Those four texts are the fixed ones from `constants/messages.ts`, as the
product rules require.

## What the API does not give a guest

`POST …/sessions` returns **only** `sessionId`, `guestId` and
`starterQuestions`. There is no chatbot name, no initials, no welcome text and
no theme colour, so every public chat is headed `GUEST_CHATBOT_FALLBACK`
("Assistant") in `constants/guest-chat.ts`. The starter questions are real.

## Citations

`done` carries them, read by `readAnswerSources` in `src/lib/answer-sources.ts`
(the Playground reads the same event). Captured from a real answer:

```json
{"messageId":"…","sessionId":"…","unanswered":false,
 "citations":[{"markerNo":2,"documentName":"Cambodia - Wikipedia",
   "locationLabel":"https://en.wikipedia.org/wiki/Cambodia","url":"http://172.31.…"}]}
```

**The API applies the source visibility itself**, so the pages never ask what
the setting is. "Hidden" sends no citations, "Name only" sends them without a
`snippet`, "Full document" sends the text too. `visibilityOf()` in `sources.ts`
reads that back off one answer, which is why `GuestChatbot` has no
`sourceVisibility` field: `GuestSessionResponse` does not carry one and
nothing needs it.

Two passages of one document arrive with the same name and no `chunkId`, told
apart only by `locationLabel` and `markerNo` — so those are part of the
identity the reader de-duplicates on. Without them "(2)" and "(4)" of one page
collapsed into a single source.

### Opening a source

Only "Full document" lets a reader open a source, which is the product rule.
What happens then depends on the channel:

| Channel | Opens |
| --- | --- |
| Public link | The document beside the chat, for **every** source. A PDF, TXT or MD file is shown in the panel (a PDF at the cited page); a DOCX or XLSX gets an "Open file" button; a scraped page is shown in a frame. |
| Web widget | A new browser tab: our file route for an uploaded file, else the scraped page itself. |

### How a cited file is opened

The chat service has `GET /public/chat/{publicToken}/sources/{documentId}?page=N`.
It answers `302`, and its `Location` is the file in MinIO, on a private network
the reader cannot reach. So the reader opens **our** route,
`/c/[slug]/d/[documentId]` (or `/w/[widgetKey]/d/[documentId]`). It asks the
Gateway for the address, reads the file on our server and passes it on
(`openGuestSource` in `routes.ts`). The `url` on each citation is not used.

- A citation **without** a `documentId` has no file to fetch, so the panel says
  "Preview is not available yet".
- The route only sends PDF, TXT, MD (as plain text), DOCX and XLSX types, never
  one the browser would run.

## The widget's allowed domains

The real block is the `frame-ancestors` header, set per request in
`src/proxy.ts` (still a TODO there). The API also refuses a question from a
website that is not allowed, with `ORIGIN_NOT_ALLOWED`, which the panel shows
as "this chat cannot run on this website".
