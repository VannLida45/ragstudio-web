# features/chatbots

Two screens, both built from Figma file `CAbOnzfKoFCcm6O7kSKUWY`:

1. **Chatbot list** — `/chatbots`, where a signed-in owner lands.
   Frames `NEW · Chatbot Management – List / Card`.
2. **Create chatbot wizard** — `/chatbots/new`, three steps then a summary.
   Frames `NEW · Chatbot Management – Create · Step 1 / 2 / 3` and
   `· Created – DRAFT`.

Both screens are **connected to the API**.

| Screen | Endpoints |
| --- | --- |
| List | `GET /api/chatbots` |
| Detail header and Overview | `GET /api/chatbots/{id}`, `GET /api/chatbots/{id}/channels`, `GET /api/models` |
| Publish / pause / resume | `POST /api/chatbots/{id}/publish` · `/pause` · `/resume` |
| Edit name and description | `PUT /api/chatbots/{id}` |
| Delete | `DELETE /api/chatbots/{id}` with `confirmName` |
| Create wizard | `POST /api/chatbots`, then `PUT /api/chatbots/{id}/config` and one `POST /api/chatbots/{id}/starter-questions` per question |

Reads live in `src/services/chatbot.service.ts`, `model.service.ts`,
`document.service.ts` and `analytics.service.ts`; saves in
`src/actions/chatbot.action.ts` and `document.action.ts`. The Overview,
Knowledge base and Configuration tabs are connected too.

The Overview's Messages card is built in `overview.ts` from one
`GET /api/analytics/chatbots/{id}/trends` call covering 60 days: the 7, 14 and
30 day ranges and the range before each one are cut from those points, so the
card switches without another call. The unanswered count comes from
`…/overview?period=MONTH` and the per-channel line from `…/channels`.
There is no "most-asked questions" anywhere, as `CLAUDE.md` requires, although
the API offers that endpoint.

The mock chatbots are **gone**: every owner screen reads the API now. Only the
channel branding (page title and theme color) still uses a mock store, see
`docs/backend-mock-gaps.md`.

**The wizard does not upload documents.** `POST /api/chatbots` takes only the
name, the description and the two models, and uploading belongs to the
knowledge base screen, so step 3 still collects files but the summary sends the
owner to the Knowledge base tab. The new chatbot's status is whatever the API
answers, not a status the screen decides.

Related: the wizard's step 2 reuses the settings sections owned by
[`features/configuration/`](../configuration/README.md). The appeal dialog lives
in [`features/appeals/`](../appeals/README.md).

---

# 1. Chatbot list

## What is built

| Feature              | Behaviour                                                              |
| -------------------- | ---------------------------------------------------------------------- |
| List view            | Table, one row per chatbot, 72px rows                                   |
| Card view            | 3 cards per row on a wide screen, 2 on a tablet, 1 on a phone           |
| View toggle          | Two icon buttons in the toolbar. List is the default                    |
| Search               | By bot name only, as the design's placeholder says                      |
| Status filter        | All statuses, Active, Paused, Pending, Draft, Disabled                  |
| Sort                 | Newest first default, Oldest first, Name (A–Z), Name (Z–A), Most messages, Fewest messages          |
| Sortable columns     | Clicking **Bot name** or **Messages** in the list header flips the sort |
| Pagination           | 6 per page, "Showing X of Y chatbots", Prev / pages / Next              |
| Stats                | Total chatbots, Active, Not live, Disabled                              |
| Empty states         | One for "no chatbots yet", one for "search matched nothing"             |
| Error state          | Shown when the call fails. 401 asks the user to sign in again           |
| Row / card actions   | `⋯` menu linking to Overview, Knowledge base, Configuration, Analytics  |

**Not built on the list screen:** delete (it lives on the Configuration tab,
where the retype-the-name dialog is), publish / pause / resume buttons, toasts.

## Files

```
src/types/chatbot.ts                 ChatbotStatus, ChatbotSort,
                                     ChatbotStatusFilter, ChatbotView
src/constants/chatbot.ts             page size, fetch size, filter + sort menus,
                                     empty + error texts
src/services/chatbot.service.ts      getChatbots() through the client in lib/
src/features/chatbots/
  README.md                          this file
  types.ts                           ChatbotSummary, ChatbotSummaryPage,
                                     from the chatbot service Swagger
  query.ts                           selectChatbots(), countChatbots() — pure
  channels.ts                        connectedChannelsOf() — pure
  overview.ts                        the Overview tab's numbers — pure
  format.ts                          chatbotInitials(), formatLastActivity()
  components/
    chatbot-list.tsx                 screen component, holds all the state
    chatbot-list-error.tsx           shown when the call fails
    chatbot-stats.tsx                the four count cards
    chatbot-toolbar.tsx              search, filter, sort, view toggle, Create
    chatbot-table.tsx                list view + the row ⋯ menu
    chatbot-card.tsx                 one card
    chatbot-card-grid.tsx            the card grid + its empty state
src/app/(user)/chatbots/page.tsx     thin page: calls the service, renders the
                                     list or the error state
```

The wizard's own files are listed in section 2.

## Flow

```
app/(user)/chatbots/page.tsx          Server Component
  getChatbots() -> items, or ChatbotListError on an ApiError
        │
        ▼
components/chatbot-list.tsx           "use client" — the only place with state
  view · search · status · sort · page
        │
        ├─ countChatbots(all)         ──► chatbot-stats.tsx
        │   counts every chatbot, never the filtered set
        │
        ├─ selectChatbots(all, query) ──► { rows, total, page, pageCount }
        │   1. filter by name search
        │   2. filter by status
        │   3. sort
        │   4. cut the page
        │
        ├─ view === "list"            ──► chatbot-table.tsx   (DataTable)
        ├─ view === "card"            ──► chatbot-card-grid.tsx ──► chatbot-card.tsx
        │
        └─ result.total > 0           ──► TablePagination
```

Changing the search, the status filter or the sort resets the page to 1. That is
the `change()` wrapper in `chatbot-list.tsx`. The view toggle does **not** reset
the page, so switching between list and card keeps you where you were.

`selectChatbots()` clamps the page to `pageCount`, so a filter that shrinks the
result can never leave the user on an empty page.

## Why `now` is a prop

`formatLastActivity()` turns an ISO date into "7 hours ago". If the component
called `Date.now()` itself, the server and the browser would compute different
text and React would report a hydration mismatch. The page reads the clock once
and passes the number down.

## Reused, not rebuilt

From `components/ui/`: `DataTable`, `TablePagination`, `StatusPill`, `Input`,
`Button`, `Avatar`, `DropdownMenu`.
From `constants/chatbot.ts`: `CHATBOT_STATUS_TONE` for the pill colours.
From `features/analytics/format.ts`: `formatNumber`.

No new library was added. HeroUI was considered and **not** used: it is not in
the approved table in `CLAUDE.md`, and it ships its own colour system that would
compete with the tokens in `globals.css`. The smooth feel comes from CSS
transitions on the existing components.

## Where this differs from the Figma

1. **Default order.** The Figma's default page 1 puts *Clinic Booking Bot* on
   page 2. A true A–Z sort puts it second. The code sorts A–Z.
2. **Footer count.** The Figma label reads "Showing 8 of 8 chatbots" on page 1.
   The mock list now holds 12, because four chatbots were added for the
   appeal states, so the real counts no longer match the design's numbers.
   The shared `TablePagination` reports the real page size, so it reads
   "Showing 6 of 8 chatbots".
3. **Row columns.** Figma's row is a library component that could not be opened
   (the Figma MCP Starter plan cut the tool calls off), so the columns —
   Bot name, Status, Docs, Messages, Last activity, `⋯` — were agreed with the
   team instead of read from the file. Check them against the design before
   sign-off.
4. **No Channels column, and no progress bar.** `ChatbotSummaryResponse` has no
   channels and no total document count, only `readyDocumentCount`. The Channels
   column, the card's Channels box and the knowledge-base progress bar were
   removed rather than filled with a made-up value. Ask the backend developer to
   add the fields if the design needs them.

## How it talks to the backend

```
GET /api/chatbots?size=100  ->  { items, page, size, totalItems }
```

`src/services/chatbot.service.ts` asks for one large page (100 is the endpoint's
maximum) and the screen does the rest in the browser. The endpoint can also
`search`, filter by `status`, `sort` and page, but the four count cards above
the list need **every** chatbot, not only the page on screen, so moving the
query to the server would need a second, unfiltered call.

Not connected yet on this screen: the access token. The `jwt` callback in
`src/auth.ts` does not save `account.access_token`, so `src/lib/api.ts` sends no
`Authorization` header and the call answers `401` — the screen then shows the
"sign in again" error state. That belongs to the auth task.

If the server ever does the paging, `query.ts` moves into the request
parameters and `chatbot-list.tsx` keeps the same state.

---

# 2. Create chatbot wizard

`/chatbots/new`. Three steps, then a summary. The chatbot is created as a
**DRAFT** — it goes live only after the owner publishes it.

## What is built

| Step                    | Fields                                                        |
| ----------------------- | ------------------------------------------------------------- |
| Stepper                 | Three steps, done steps get a tick, current step is marked     |
| 1 · Basic info          | Bot name (required, 50, counter), Description (200, counter)    |
| 2 · Model and behavior  | The same sections as the Configuration tab (see below)          |
| 3 · Knowledge base      | Dropzone, Import from URL (1–10 links), Added sources table     |
| Summary                 | "X was created", DRAFT pill, four Next steps with links         |
| Aside                   | Live Preview card + Publish checklist                           |

Step 2 renders, in this order:

Models · Behavior · Answer behavior (with Starter questions) · Advanced
configuration (collapsed).

Those components come from
[`features/configuration/components/`](../configuration/README.md). The wizard
passes `mode="create"`, which is the one difference: the **embedding model is a
real Select here** and read-only on the Configuration tab, because it can never
be changed after creation.

**Not built:** the "name already exists" server error (needs the Gateway),
upload progress and the duplicate Replace / Skip prompt (those belong to the
knowledge-base task), toasts.

## Files

```
src/features/chatbots/components/
  create-chatbot-wizard.tsx    the wizard. Holds every step's state
  wizard-stepper.tsx           the three-step bar
  step-basic-info.tsx          step 1
  step-knowledge-base.tsx      step 3 (dropzone, URL list, sources table)
  sources-table.tsx            the sources list of step 3
  wizard-aside.tsx             Preview card + Publish checklist
  created-summary.tsx          the screen after the chatbot is created
src/app/(user)/chatbots/new/page.tsx
src/constants/knowledge-base.ts  file types, 20 MB, 1–10 links, fixed text
src/types/knowledge-base.ts      KnowledgeSource, DocumentStatus, SourceKind
```

Step 2 has no file of its own: the wizard composes the configuration sections
directly.

## Flow

```
app/(user)/chatbots/new/page.tsx       Server Component
  passes the model lists + NEW_CHATBOT_DEFAULTS
        |
        v
create-chatbot-wizard.tsx              "use client"
  step       0 | 1 | 2
  basic      { name, description }        -> basicInfoSchema
  config     every setting                -> configSchema
  sources    KnowledgeSource[]            (no schema; step 3 is optional)
  submitted  false until Continue is pressed
  createdId  null until the chatbot is made
        |
        +-- createdId set?  -> created-summary.tsx and nothing else renders
        |
        +-- Continue / Create chatbot -> next()
              1. setSubmitted(true)        -> errors become visible
              2. validate the current step -> stop if invalid
              3. not the last step -> step + 1, setSubmitted(false)
              4. last step          -> createdId = "bot_new"
        |
        +-- Back -> step - 1, errors hidden again
```

`stepValid` only checks the step the owner is on, so step 2's errors never block
step 1. Step 3 is always valid, which is what "Optional · skippable" means — and
with no sources added, the footer also offers **Skip and create**.

## Product rules this screen follows

From `CLAUDE.md`:

- Bot name **50**, description **200**, starter questions **max 4**, custom
  tone **300**.
- New chatbots are **DRAFT**. The note under step 1 says so, and the Preview
  card shows a DRAFT pill.
- The **embedding model is chosen at creation** and can never change.
- Files: **PDF, DOCX, TXT, MD, XLSX, max 20 MB each**.
- Web import: **1–10 links, one link = one page**. The helper text says "pages
  they link to are not scraped" — the word "crawl" is never used.
- Document status is one of **QUEUED, PROCESSING, READY, FAILED**. A new row
  starts QUEUED. While its file or link is on its way, the row says
  **Uploading** or **Scraping** (wizard-only labels, `sources.uploading` and `sources.scraping` in the `chatbots` messages).
- The **publish checklist** is 1 ready document + a model + 1 channel. It is in
  the aside on every step.

## Where this differs from the Figma

1. **No fallback model** in step 2 — same reason as on the Configuration tab.
   `CLAUDE.md` says the owner picks the chat model only. See
   [`features/configuration/README.md`](../configuration/README.md).
2. **Step 2's helper text was written fresh.** The Figma's text layer names for
   this screen are duplicated leftovers (several fields are all named
   "Primary model *"), so only the field and section names could be read from
   the file. Check the wording.
3. **Field widths.** The Figma uses a fixed 908px form and a 380px aside. This
   uses a 3-column grid (form spans 2) so it also works on a laptop and a
   phone.
4. **The chatbot is saved when the first source is added.** The Figma shows
   documents being indexed while the owner is still on step 3. A document needs
   a chatbot to belong to, so adding the first file or link creates the chatbot
   as a draft. An owner who leaves the page keeps that draft in their list.
   Back still works: step 2 then shows the embedding model read-only, and
   **Create chatbot** saves what changed in steps 1 and 2 before the summary.

## How it talks to the backend

`next()` on the last step calls `createChatbot()` in
`src/actions/chatbot.action.ts`, which does three things in order:

```
POST /api/chatbots                        name, description, chatModelId, embeddingModelId
PUT  /api/chatbots/{id}/config            the rest of step 2 (full replace)
POST /api/chatbots/{id}/starter-questions one call per question
```

The chatbot exists as soon as the first call succeeds. If the settings calls
fail after that, the summary still opens and warns that the model and behavior
settings need saving again on the Configuration tab.

The config call sends `confirmReindex: true`: the chunk size is being set for
the first time and the new chatbot has no documents, so nothing is re-indexed.

Step 3 sends each source as soon as it is added, one after the other:

```
first source added  -> createChatbot()                 (the three calls above)
each file           -> POST /api/chatbots/{id}/documents   (upload-progress.ts, with a progress bar)
each 10 links       -> importLinks()                   (one import job)
```

The table shows the chatbot's documents as the API lists them (`useDocuments`,
read again every 5 seconds while one is QUEUED or PROCESSING), then the rows
still waiting, on their way, or failed. Removing a document row deletes the
document. **Create chatbot** and **Skip for now** both make the chatbot if no source has
made it yet, then open the summary. `app/(user)/chatbots/new/layout.tsx` adds the
TanStack Query provider.
