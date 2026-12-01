# features/appeals

The owner's **appeal dialog** for a chatbot an admin disabled. It opens from the
**Request appeal** button on the chatbot header, so it works from any chatbot tab.

Connected to the API (see "Data" below). The dialog only loads once, with the
page, so it uses no TanStack Query hook.

## What is built

One dialog whose body changes with `step`. The frame stays mounted, so moving
between screens does not re-open the dialog.

| Step     | Title                            | What the owner sees                                   |
| -------- | -------------------------------- | ----------------------------------------------------- |
| `reason` | "Why was this chatbot disabled?" | Reason from admin, the facts, "What happens next"      |
| `form`   | "Submit an appeal"               | Admin reason again, then the message box              |
| `track`  | "Appeal status"                  | The decision, the timeline, the facts and the message |

The `track` step covers all three appeal statuses, including the two the
Figma does not draw: a **rejected** appeal (rejection reason + **Submit new
appeal**) and an **approved** one (the chatbot is now PAUSED).

If the chatbot is DISABLED again after an approved appeal, that old appeal is
ignored (in the chatbot layout), so the dialog opens at `reason` and the owner
can send a new appeal.

Plus: character counter `0 / 500`, the required-message error, the submit button
disabled until the message is valid, and the three-step review timeline.

## Files

```
src/features/appeals/
  README.md                    this file
  flow.ts                      which step opens, and whether an appeal can be sent
  schemas.ts                   Zod: appealSchema (message, 1..500)
  map.ts                       toAppeal(): AppealResponse -> Appeal
  format.ts                    formatAppealDate(), DISPLAY_TIME_ZONE
  components/
    owner/                     the owner's screens (this section)
      appeal-dialog.tsx        the dialog, the step machine, the three bodies
      appeal-form.tsx          the message box, counter, validation
      appeal-timeline.tsx      submitted -> reviewed -> decision
      appeal-details.tsx       AppealDetails list + NoticeCard box
    admin/                     the admin's screens (see "Admin side")
src/types/appeal.ts            Appeal, AppealStatus, DisableRecord
src/constants/appeals.ts       APPEAL_MESSAGE_MAX, APPEAL_STATUS_TONE,
                               APPEAL_APPROVED_STATUS, APPEAL_COPY.guestsSee
                               (and the admin text, which stays English)
src/messages/<locale>/appeals.json   every fixed text of the owner's dialog,
                               in English, Khmer and Korean
```

## Text and language

The owner's dialog is translated (English, Khmer, Korean). Its text is in
`src/messages/<locale>/appeals.json` and is read with
`useTranslations("appeals")`; Close, Cancel, "Required" and the chatbot status
words come from the shared `common` messages. Dates use
`formatAppealDate(iso, locale)`, so they follow the owner's language. The
dialog sets its own `lang`, because it is drawn outside the page.

Not translated: the admin's reason, the owner's message, names, and the
"Guests see" value, which quotes the real guest message. The admin screens
stay English and keep their text in `constants/appeals.ts`.

## Flow

```
(user)/chatbots/[chatbotId]/layout.tsx   Server Component
  disabledBy = { reason: chatbot.disabledReason } (or null)
  appeal     = newest of GET /api/chatbots/{id}/appeals, only loaded for a
               DISABLED or PAUSED chatbot, or one with a disable reason
        |
        v
features/chatbots/components/chatbot-detail-header.tsx
  DISABLED -> "Request appeal" is the primary button.
  Any other status with an appeal -> "View appeal status" in the ... menu,
  because a chatbot that won its appeal is PAUSED and its button is Resume.
  Renders <AppealDialog> whenever disabledBy is set.
        |
        v
appeal-dialog.tsx   "use client"

  opens at track    when the newest appeal is still about this disable
  opens at reason   otherwise: no appeal yet, or the last one is over and
                    an admin has disabled the chatbot again (flow.ts)

  reason  --Submit appeal--> form
          --Close----------> closed

  form    --Cancel---------> track   (came from a rejection)
          --Cancel---------> reason  (came from the reason screen)
          --Submit (valid)-> track   (writes the new PENDING appeal)

  track   --Submit new-----> form    (only when the appeal was REJECTED)
          --Close----------> closed
```

`flow.ts` decides this from two things only: the chatbot's status and the
newest appeal. `canSubmitAppeal` is the API's own rule — a DISABLED chatbot
with no appeal waiting — so the dialog never offers a button the API would
refuse, and the one-pending rule is kept by not showing the form rather than
by failing a send.

| Chatbot state       | Opens at | Can send an appeal?           |
| ------------------- | -------- | ----------------------------- |
| DISABLED, no appeal | `reason` | Yes, **Submit appeal**        |
| DISABLED, PENDING   | `track`  | No, the status only           |
| DISABLED, REJECTED  | `track`  | Yes, **Submit new appeal**    |
| PAUSED, APPROVED    | `track`  | No, the appeal already worked |
| DISABLED, APPROVED  | `reason` | Yes, **Submit appeal**        |

The last row is a chatbot an admin disabled **a second time**. Approving an
appeal releases the chatbot to PAUSED, so an approved appeal is finished; a
chatbot reading DISABLED again is under a new disable, with a new reason, and
the owner appeals it from the start. The old decision is not hidden: the
"Appeal status" row on the reason screen names it ("Previous appeal: Approved
on …") instead of saying no appeal was ever sent.

Before `flow.ts` the dialog opened at `track` whenever any appeal existed.
An owner whose chatbot was disabled, appealed, approved, then disabled again
landed on the old "Appeal approved" screen with a **Resume chatbot** button
that a disabled chatbot cannot use — and no way to appeal. That is the bug
these rules fix.

"Max. 1 pending appeal per chatbot" is shown next to the submit buttons, from
`form.onePending` in `appeals.json`.

## Product rules this flow follows

From `CLAUDE.md`:

- Appeal only for a chatbot an admin **disabled**. The header renders the
  dialog only when that chatbot has a disable record. A chatbot whose appeal
  was approved keeps its record, so the owner can still read the decision.
- **One pending appeal at a time**, **max 500 characters**. A chatbot that
  already has an appeal opens at its status and is never offered the form,
  so a second appeal cannot be started.
- **After a rejection the owner can send a new one** — the "Submit new appeal"
  button on the `track` step.
- An approved appeal puts the chatbot in **PAUSED**, not ACTIVE, and the owner
  resumes it themselves. The approved notice and the timeline both say
  `DISABLED -> PAUSED`, the pill reads PAUSED and **Resume chatbot** is the
  last button, as `appeal-status-pause.png` draws it.

  The approved screen belongs to a chatbot the approval released, so it is
  shown for a PAUSED chatbot, not for one that reads DISABLED (see the table
  above). `APPEAL_APPROVED_STATUS` in `constants/appeals.ts` is the PAUSED
  the pill shows.

  **Resume chatbot** on that screen opens the usual resume confirm, which
  calls the API. The header reads its status from the API's answer only
  (`const status = chatbot.status`), so nothing here guesses a status.
- Guests see "This chatbot has been disabled" (`GUEST_MESSAGES.disabled`) — shown
  in the facts list from `APPEAL_COPY.guestsSee`.

## One pill, and which one

Every screen shows a single status pill, as the Figma frames do, but which
status it shows changes:

| Screen                 | Pill       | Why                                      |
| ---------------------- | ---------- | ---------------------------------------- |
| `reason`, `form`       | `DISABLED` | The chatbot's own status                 |
| `track`, appeal `PENDING`  | `PENDING`  | The appeal is the news; the bot is still DISABLED |
| `track`, appeal `REJECTED` | `REJECTED` | Same, and the bot stays DISABLED         |
| `track`, appeal `APPROVED` | `PAUSED`   | The appeal is over; the approval is what released the bot, even if its own status still reads DISABLED |

`APPEAL_STATUS_TONE.PENDING` is **warning** (amber), not info (blue): the
frames draw a waiting appeal in the same amber as a paused chatbot. The blue
info tone still belongs to the PENDING *chatbot* status.

## Why the timezone is pinned

`format.ts` sets `DISPLAY_TIME_ZONE = "Asia/Phnom_Penh"` and passes it to every
`toLocaleDateString` / `toLocaleTimeString` call.

Without it, those functions use whatever timezone the runtime is in. The server
would print one time and the browser another for the same date, and hydration
would fail. There is a `TODO` to use the signed-in user's own timezone once the
account profile stores one.

## The Figma frames

`docs/figma/appeal/` holds the seven frames this flow is built from:

| Frame                        | Screen                                    |
| ---------------------------- | ----------------------------------------- |
| `view-admin-reason.png`      | `reason`                                  |
| `submit-appeal-message.png`  | `form`, empty                             |
| `message-error.png`          | `form`, over the limit                    |
| `appeal-status-pending.png`  | `track`, appeal PENDING                   |
| `appeal-status-rejected.png` | `track`, appeal REJECTED                  |
| `appeal-status-pause.png`    | `track`, appeal APPROVED, chatbot PAUSED  |
| `submited-appeal.png`        | not built, see below                      |

Where this still differs:

1. **The "already pending" modal is not built.** `submited-appeal.png` answers
   pressing **Submit appeal** while an appeal is waiting. The owner is never
   offered that button now, so the screen has nothing to answer. Its facts
   live on the `track` step instead.
2. **No "Track appeal" button on the reason screen.** `view-admin-reason.png`
   draws one next to "Appeal status: No appeal submitted yet". There is
   nothing to track at that point, and a chatbot that does have an appeal
   opens at `track` anyway, so the button is left out.
3. **The form reason is the full one.** `submit-appeal-message.png` shortens
   the admin's reason on the form screen. Both screens read the same
   `disabledBy.reason`, so there is one source of truth instead of two.
4. **No toasts.** The Figma shows "Appeal rejected" and "Appeal approved"
   toasts. Those arrive with the Gateway notification, not with this dialog.

The decision screens drop the "Your appeal message" box, as the rejected and
approved frames do. Only the pending frame shows it.

## The appeal message field

`appeal-form.tsx` lays its one field out itself instead of using the shared
`FormField`. The frames put the counter **under** the box, on the same line as
the help text, and label the field with the word "Required"; `FormField` puts
its counter beside the label and marks required with a red asterisk. Changing
`FormField` would move the counter on every other form in the app, so the
appeal field is built from `Label` + `Textarea` here.

The box turns red and the error appears as soon as the message passes 500
characters: a 2px `border-danger` line around the box, as `message-error.png`
draws it, which stays red while the owner keeps typing (the `aria-invalid`
rules in `components/ui/textarea.tsx` beat the purple focus border). An empty
box only complains once the owner has tried to send it.

## Data

- Read: `GET /api/chatbots/{id}/appeals` (newest first) in the chatbot layout,
  through `src/services/appeal.service.ts`. If it fails, the dialog shows
  the `loadError` text instead of a step, so the owner is never offered a
  second appeal by mistake.
- Write: `POST /api/chatbots/{id}/appeals` through `submitAppealAction` in
  `src/actions/appeal.action.ts`. Errors (`APPEAL_PENDING`,
  `APPEAL_NOT_ALLOWED`, ...) show text from `submitError` in `appeals.json` (the code -> key map is
  `SUBMIT_ERROR_KEY` in `appeal-dialog.tsx`).
- The API has no field yet for "Appeal ID".
  That row shows `NO_API_DATA` ("XXX"); search for `NO-API:`.

## Admin side

`/admin/appeals` lists every appeal. `/admin/appeals/[appealId]` is the same
screen with that appeal's drawer already open. Frames: `docs/figma/admin/appeal/`.

```
components/admin/
  admin-appeal-list.tsx        summary cards, status filter, table, pagination
  admin-appeal-drawer.tsx      "Appeal detail" panel; Reject / Approve on PENDING
  appeal-decision-dialog.tsx   "Approve appeal" / "Reject appeal" pop-up
```

- Approve: reason is optional (product rule). An empty reason is not sent.
  Until the backend makes it optional, the API may refuse it; the toast then
  asks for a reason (`ADMIN_APPEAL_SCREEN_COPY.approveNeedsReason`).
  The appeal becomes APPROVED and the chatbot PAUSED.
- Reject: reason is required (`appealDecisionSchema("reject")`). The chatbot
  stays DISABLED and the owner may appeal again.
- Data comes from the API (connected):
  - `GET /api/admin/appeals` (status filter, paged) through `/admin/api/appeals`
    and TanStack Query (`hooks.ts`), with owner and admin names from
    `GET /api/admin/users?ids=` in one call per page (`load.ts`, `map.ts`).
  - The three counts: PENDING, and APPROVED / REJECTED with `decidedFrom` /
    `decidedTo` for this month in the admin's time zone (`month.ts`), through
    `/admin/api/appeals/counts`.
  - `/admin/appeals/[appealId]` loads `GET /api/admin/appeals/{id}`.
  - Approve and reject: `src/actions/appeal.action.ts` →
    `src/services/admin-appeal.service.ts`.
- The owner screens above are connected too (see "Data").
