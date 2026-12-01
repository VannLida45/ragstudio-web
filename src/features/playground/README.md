# features/playground

The **Playground**: `/playground`, where an owner tests a chatbot before
sharing it. `/chatbots/[chatbotId]/playground` opens the same screen.

**Connected to the API.**

| What | Endpoint |
| --- | --- |
| Chatbot picker | `GET /api/chatbots` (summaries only) |
| The chatbot being tested | `GET /api/chatbots/{id}` + `GET /api/models`, through our own route `app/api/chatbots/[chatbotId]` |
| Source visibility | `GET /api/chatbots/{id}` → `config.sourceVisibility` |
| Asking a question | `POST /api/chat/playground`, streamed, through our own route `app/api/chat/playground` |

## How a question is answered

```
chat-composer -> hooks.ts usePlaygroundChat
                   -> stream.ts askPlayground()
                        -> POST /api/chat/playground        (our route)
                             -> streamPost() in lib/api.ts  (the Gateway)
                   <- token, token, token …  written into the message
                   <- done   { sessionId, … }  kept for the next question
                   <- error  { code }          shown as text from messages/playground.json
```

Streaming cannot go through a server action, so it goes through a route
handler. The answer is written into the message while it arrives, so the
owner reads it as it streams.

`sessionId` comes back with the first answer and is sent with every question
after it, so the chatbot keeps the thread. **Reset conversation** forgets it
and the next question starts a new session. Nothing is saved in the browser.

## Sources

`sources.ts` reads the citations out of the `done` event. The stream is still
typed as an untyped object in Swagger, so the fields are the ones the backend
gave in `docs/frontend-answers.md` (Q10), the same shape as
`ReportSourceResponse`:

```
{ markerNo, documentId, documentName, snippet, locationLabel, chunkId }
```

The event sends **more than one list**: `retrievedChunks` is everything the
engine matched, `citations` only what it quoted. All of them are read and
merged, each passage once (recognised by `chunkId`, else document and
location), because reading one list alone showed 1 source for an answer that
cited 4. Numbers the answer already uses are kept and the rest fill the gaps,
so no two cards share a number. `passage`/`content`/`text` are accepted for
`snippet`, and `location`/`sourceUrl`/`url` for `locationLabel`. A payload it
cannot read becomes an empty list, never an error, so a changed shape costs
the sources and not the answer. `tests/sources.test.mjs` covers it.

### Citations in the answer

`citations.ts` splits the answer text on the markers the engine writes, so
each one becomes a chip the owner can click. `[1][2]`, `[1, 2]` and `(2, 4)`
all give two chips, so an answer backed by two documents opens either of them.

The engine writes **round** brackets (`… Southeast Asia (2) … (2, 4).`), which
also appear in ordinary writing, so a `(2)` is only read as a citation when
every number in it is one the answer really came back with. Square brackets
are always citations. A chip is only clickable when that source exists, and
never when the visibility is `HIDDEN`. Clicking one keeps the panel open and
highlights that source, scrolling it into view. A half written `[1` stays as
text while the answer is still streaming. `tests/citations.test.mjs` covers it.

### Source visibility

The playground uses the saved settings, so it follows the chatbot's own
`sourceVisibility` exactly as a channel does:

| Setting | What the playground shows |
| --- | --- |
| `FULL_DOCUMENT` | Document name, location, and the matched passage |
| `NAME_ONLY` | Document name and location only, no passage |
| `HIDDEN` | No sources button at all |

## What is not built yet

- **Opening a source.** `RetrievedSource.url` is always `null`: owners have no
  document viewer page yet, so the panel hides its "Open" control. The
  knowledge base has `DocumentPreview`, but no route points at one document.
- **Reporting an answer.** Playground answers cannot be reported, by product
  rule, so there is nothing to build.

## Product rules this screen follows

- The playground is **not available for DRAFT or DISABLED** chatbots
  (`PLAYGROUND_BLOCKED_STATUSES`). The API refuses both with
  `CHATBOT_NOT_AVAILABLE`, so the screen blocks them before asking.
- It **uses the saved settings only**: no model switch and no compare.
- It **counts as its own channel** in analytics, which the header says.
