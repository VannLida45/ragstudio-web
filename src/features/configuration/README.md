# features/configuration

The **Configuration tab** of one chatbot: `/chatbots/[chatbotId]/configuration`.

This folder also owns the **shared settings fields**. The create wizard
(`features/chatbots/`) imports the same section components, so a setting is
written once and looks the same in both places.

**Connected to the API.** The saved settings come from
`GET /api/chatbots/{id}` and the Save button writes them back with
`PUT /api/chatbots/{id}/config`. The model lists come from `GET /api/models`.
The create wizard starts from `NEW_CHATBOT_DEFAULTS` in
`constants/chatbot.ts` (product defaults) and the admin's default models.

## What is built

| Section                  | Fields                                                          |
| ------------------------ | --------------------------------------------------------------- |
| Models                   | Chat model, Embedding model (read-only here)                     |
| Behavior                 | System instructions, Tone preset, Custom tone (when tone = Custom) |
| Answer behavior          | Answer length, Formatting, Language, Starter questions, Source visibility |
| Advanced configuration   | Collapsed. Generation, Retrieval, Chunking                       |
| Save bar                 | Unsaved-changes line, Discard, Save changes                      |
| Aside                    | This chatbot (name + status), Danger zone                        |
| Re-index dialog          | Asked when chunk size or overlap changed                         |
| Delete dialog            | Retype the bot name to enable the button                         |

## Files

```
src/features/configuration/
  README.md                     this file
  schemas.ts                    Zod: makeBasicInfoSchema(taken, t), makeConfigSchema(t)
  validate.ts                   fieldErrors(), reindexChanges()
  components/
    configuration-form.tsx      the screen. Holds all state
    settings-sections.tsx       ModelsSection, BehaviorSection,
                                AnswerBehaviorSection
    advanced-settings.tsx       the collapsible advanced block
    starter-questions-field.tsx add / remove / drag to reorder, max 4
    reindex-dialog.tsx          confirm before a re-index
src/app/(user)/chatbots/[chatbotId]/configuration/page.tsx
```

Added to shared folders for this screen:

```
features/chatbots/components/danger-zone-card.tsx
                                the delete card, shared with the Overview
src/types/chatbot.ts            ChatbotConfig, LlmModel, and the option unions
src/constants/chatbot.ts        limits, ADVANCED_RANGES
src/constants/configuration.ts  option values, error codes with their own text
src/messages/<locale>/configuration.json   all text (en, km, ko)
src/components/ui/textarea.tsx  new
src/components/ui/label.tsx     new (Radix Label)
src/components/ui/switch.tsx    new (Radix Switch)
src/components/ui/segmented.tsx new (Radix ToggleGroup)
src/components/ui/dialog.tsx    new (Radix Dialog)
src/components/ui/form-field.tsx new: FormField, LockedNote, FieldSection
```

No new dependency was needed for these: the installed `radix-ui` package
already exports Dialog, Label, Switch, ToggleGroup and Collapsible.

## Flow

```
page.tsx (Server Component)
  getChatbot(id) + getModels(), then toConfigValues(config, starterQuestions)
        |
        v
configuration-form.tsx   "use client"
  committed   = what is saved on the server
  values      = what is on screen
  dirty       = JSON.stringify(values) !== JSON.stringify(committed)
        |
        +-- set(key, value) ------> values
        |
        +-- Save changes
        |     1. setSubmitted(true)  -> errors become visible
        |     2. makeConfigSchema(t).safeParse(values)  -> stop if invalid
        |     3. reindexChanges(committed, values)
        |          empty      -> commit()
        |          not empty  -> open ReindexDialog, commit() on confirm
        |     4. commit(): committed = values, show "Changes saved"
        |
        +-- Discard --------------> values = committed
```

`errors` is `{}` until the owner presses Save. That way a half-typed field does
not turn red while they are still typing.

## Product rules this screen follows

From `CLAUDE.md`:

- **Chat model only.** The owner picks the chat model. There is **no
  per-chatbot fallback model** — see the deviation note below.
- **Embedding model can never change.** `mode="edit"` renders it as read-only
  text with a lock note. `mode="create"` (the wizard) renders a real Select.
- **Chunk size / overlap need a confirm dialog** because they re-index every
  document. `reindexChanges()` builds the "512 -> 768" lines the dialog shows.
- **Starter questions: max 4.** The "+ Add question" link disappears at 4.
- **Custom tone: max 300 characters.**
- **Delete chatbot: retype the bot name.** The button stays disabled until the
  typed text matches exactly.
- **A DISABLED chatbot can still be edited.** The aside says so. Publish and
  Resume are not on this screen at all.

## Where this differs from the Figma

1. **No fallback model.** The Figma has a `Field / Fallback model (optional)`
   next to the primary model. `CLAUDE.md` says plainly: "Owner picks the chat
   model only. There is no per-chatbot fallback model." The rule won; the field
   is not built. **Please confirm which one is current.**
2. **Field labels and helper text.** Many text layers in the Figma file are
   duplicated leftovers — several different fields all have the layer name
   "Primary model *" and four sections are all named "ANSWER BEHAVIOR". The
   section and field *names* were taken from the frame names, which are
   correct, and the helper sentences were written fresh. **Check the wording
   against the design.**
3. **Advanced configuration is one collapsible block.** The Figma shows it both
   collapsed and expanded; this is the expanded state behind a disclosure.
4. **Grounding and citations is not shown.** Answering only from the owner's
   documents, with citations, is always on, so it is not a setting.

## How it talks to the backend

`commit()` in `configuration-form.tsx` is the one place that writes. It calls
`saveChatbotConfig()` in `src/actions/chatbot.action.ts`, which does:

```
PUT  /api/chatbots/{id}/config               full replace of every setting
GET  /api/chatbots/{id}/starter-questions    to see what is saved now
DELETE / PUT / POST …/starter-questions/…    to make them match the form
PUT  …/starter-questions/order               only when the order differs
```

`map.ts` holds the naming differences: the API says `tone` for `tonePreset`
and `formatting` (`RICH_TEXT` / `PLAIN_TEXT`) for `answerFormat`, and it spells
full source visibility `FULL_DOCUMENT`.

Starter questions are their own endpoints. `starter-sync.ts` plans the calls:
rows are matched to saved questions by text, so a dragged row keeps its
question and only the order is saved. Other rows reuse the remaining saved
questions (an edit), extra saved ones are deleted first (so adding never hits
the limit of 4), new ones are added at the end, and then the order is saved
with `PUT …/starter-questions/order` if it differs from the screen.

`confirmReindex` is sent as true **only** from the re-index dialog, the one
that warns that every document is indexed again.
