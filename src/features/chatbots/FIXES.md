# Create wizard — review fixes (2026-10-29)

Six changes on `/chatbots/new`: five problems found in review, plus moving the
step bar onto HeroUI Tabs. Figma could not
be re-read (the MCP server is over its Starter-plan tool-call quota), so the
fixes follow the written notes plus the tokens already in `globals.css`.

Two of them needed a **second pass** after review — the sidebar fix was
incomplete and the stepper colours were wrong. Both are written up below in
their own sections.

---

## 1. Layout did not react to hiding the sidebar

**What was wrong.** The cards used viewport breakpoints (`xl:grid-cols-3`).
The sidebar is `18rem` (288px) open and `5rem` (80px) collapsed, so the content
area swings by 208px — but `xl:` only measures the **window**. At a 1280px
window with the sidebar open the three-column layout switched on while the
content box was only ~900px wide, so the cards were squeezed. Collapsing the
sidebar changed nothing, because the window had not changed.

**Fix.** Container queries. `@container` is declared once on the content area:

```
src/app/(user)/layout.tsx    SidebarInset className="bg-page @container …"
src/app/(admin)/layout.tsx   same
```

Screens now use `@`-prefixed variants, which measure that box instead of the
window:

| File | Before | After |
| ---- | ------ | ----- |
| `create-chatbot-wizard.tsx` | `xl:grid-cols-3` / `xl:col-span-2` | `@6xl:grid-cols-3` / `@6xl:col-span-2` |
| `configuration-form.tsx` | same | same |
| `appeal-screen.tsx` | same | same |
| `wizard-stepper.tsx` | `sm:grid-cols-3` | `@2xl:grid-cols-3` |
| `chatbot-stats.tsx` | `sm:grid-cols-2 xl:grid-cols-4` | `@xl:grid-cols-2 @5xl:grid-cols-4` |
| `chatbot-card-grid.tsx` | `md:grid-cols-2 xl:grid-cols-3` | `@2xl:grid-cols-2 @5xl:grid-cols-3` |
| `advanced-settings.tsx` | `sm:grid-cols-2` (×3) | `@2xl:grid-cols-2` |

The form column also gets its own `@container`, so the field grids inside it
measure **the column**, not the whole page:

```tsx
<form className="… @container @5xl:col-span-2 …">
```

**Gotcha worth knowing.** `@container` and an `@5xl:` variant must **not** sit
on the same element. A container query variant looks at the nearest *ancestor*
container, so an element that declares the container cannot query itself — the
variant would silently never match. That is why the declaration lives in the
layout and the variants live on the children.

Breakpoints are container widths, not window widths: `@xl` 36rem, `@2xl` 42rem,
`@5xl` 64rem. Verified in the built CSS:
`@container (min-width: 36rem | 42rem | 64rem)`.

### Second pass — container queries alone were not enough

Reported again after review: collapsing the sidebar still moved nothing. Two
more causes, both real.

**a) `max-w-content` ate the extra space.** Every one of these screens was
capped at `max-w-content` (75rem = 1200px). Collapsing the sidebar frees 208px,
and all of it became **empty margin on the right** — the cards grew a few pixels,
hit the cap and stopped. That is exactly "not responsive".

Centring the capped block (`mx-auto`) was tried first and rejected: it makes the
block slide sideways but never wider. The instruction was *full content width*,
so **the cap is gone** on these three screens and they fill the content area:

| File | Root element |
| ---- | ------------ |
| `create-chatbot-wizard.tsx` | `flex w-full flex-col gap-8` |
| `appeal-screen.tsx` | `@5xl:grid-cols-3 grid w-full gap-6` |
| `created-summary.tsx` | `w-full` |

Hiding the sidebar now hands all 208px to the content.

**Still capped on purpose.** Short centred notices stay narrow, because a
one-line message stretched across an ultrawide monitor reads badly:

- the "no chatbots yet" empty state in `chatbot-list.tsx`
- the "Nothing to appeal" box in `app/(user)/chatbots/[chatbotId]/appeal/page.tsx`

**Trade-off to know about.** `CLAUDE.md` calls `max-w-content` "the 1200px page
container", and the landing page, navbar, footer and account screens all keep it.
These three app screens now deliberately differ. On a very wide monitor the form
rows get long. If that turns out to look wrong, the fix is to put
`max-w-content mx-auto` back on the three roots above — nothing else depends on
it.

**b) The 3-column threshold was too high.** `@6xl` is 72rem (1152px). With the
content area at a common laptop width the query gave the same answer whether
the sidebar was open or shut, so the column count never changed. Lowered to
`@5xl` (64rem = 1024px), which sits just above what the layout actually needs
(aside 380px + form ~560px + gap).

Measured at a 1366px window with `p-8` padding:

| Sidebar | Content width | Columns |
| ------- | ------------- | ------- |
| open (18rem) | 1366 − 288 − 64 = **1014px** | 1 |
| collapsed (5rem) | 1366 − 80 − 64 = **1222px** | **3** |

On a very wide monitor it stays at 3 columns either way — correct, there is room
for three columns regardless — but with the cap gone the three columns
themselves get wider, so the change is still visible.

### Also fixed on the way

`features/appeals/mocks.ts` pointed its pending appeal at `bot_clinic`, which a
teammate had replaced with `bot_student` (Student Services, still DISABLED).
`/chatbots/bot_clinic/appeal` was returning **404**. The mock now references
`bot_student` and the screen renders again.

---

## 2. Stepper line colours

**Reported twice.** The first pass made every reached bar green, which was
wrong. The rule is three colours, one per state:

| Bar | Meaning |
| --- | ------- |
| **green** | done |
| **black** | doing it now |
| **grey** | will do it |

```tsx
done ? "bg-success" : active ? "bg-inverse" : "bg-muted"
```

So the bars read:

| On step | Bars |
| ------- | ---- |
| 1 | black · grey · grey |
| 2 | green · black · grey |
| 3 | green · green · black |

The badge beside each label uses the same three states — solid green with a
white check when done, black with a white number while doing it, grey when
still to do.

**Why the done badge holds an icon and the others hold numbers.** Solid
`--success` (`#2e9e66`) against white is about 3.5:1. That passes the 3:1 rule
for icons and graphics but fails the 4.5:1 rule for small text, so the green
badge only ever shows the check **icon**. The black badge (`--bg-inverse`) has
very high contrast, so a numeral on it is fine.

---

## 3. Bot name: no duplicate check, and the required message never appeared

**Two separate bugs.**

**a) Duplicates were accepted.** There was no check at all.
`makeBasicInfoSchema(taken)` in `features/configuration/schemas.ts` now refines
the schema:

```ts
export function makeBasicInfoSchema(taken: string[]) {
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  return basicInfoSchema.refine(
    (v) => !used.has(v.name.trim().toLowerCase()),
    { path: ["name"], message: NAME_TAKEN_MESSAGE },
  );
}
```

Matching ignores case and surrounding spaces, so `customer support` also
clashes with `Customer Support`. The names come from the page:

```tsx
existingNames={chatbotsMock.map((bot) => bot.name)}
```

The Gateway stays the real authority — it can still reject a name created in
another tab. This only catches it early.

**b) The required message was hidden.** The Figma frame is named *"Step 1 Basic
info – empty (Continue disabled)"*, so Continue is now `disabled` while the
step is invalid. But that alone made things worse: with the button
unclickable, `next()` never ran, `submitted` never flipped, and
"Bot name is required" never showed — the screen just sat there dead.

So errors now appear on three different triggers:

| Error | Shows when |
| ----- | ---------- |
| Name is required | the owner leaves the name box (`onBlur`) — or presses Continue |
| Name already taken | immediately, while typing |
| Description too long | only on Continue |

The duplicate shows at once on purpose: typing more of the same name cannot fix
it, so hiding the reason would only confuse. "Required" waits for blur so the
field does not turn red the moment the form opens.

---

## 4. Focused text inputs had a black border, not purple

**What was wrong.** Two different focus treatments were in the codebase:

- `components/ui/textarea.tsx` used `focus-visible:border-line-strong`, and
  `--border-strong` is `#111111` — **black** in light mode. (In dark mode that
  same token is already the accent, which is why it only looked wrong in
  light.)
- `components/ui/select.tsx` used `border-line-strong` when open — same black.
- Both also set `outline-none`, which killed the global purple
  `:focus-visible` outline, leaving the black border as the only signal.

`components/ui/input.tsx` was already correct (`focus-visible:border-ring`, and
`--ring: var(--accent)`).

**Fix.** Focus is the purple accent (`--accent: #4b3fd1`) everywhere:

```
textarea.tsx   focus-visible:border-accent focus-visible:ring-accent/30 focus-visible:ring-[3px]
select.tsx     open ? "border-accent" : "border-line hover:border-accent"
step-basic-info.tsx  the name Input spells out focus-visible:border-accent too,
                     so a local `border-line` cannot win over it
```

**Note on scope.** `select.tsx` is shared, so Selects on the admin screens now
also turn purple when open instead of black. That matches the stated intent and
matches what dark mode already did, but it is a visual change outside
`/chatbots/new` — flag it if the team wants it reverted.

---

## 5. Clickable buttons showed the text cursor

**What was wrong.** Tailwind CSS v4 removed `cursor: pointer` from its
preflight for `<button>`. Nothing in `globals.css` put it back, so every button
in the app showed the default arrow.

**Fix.** One base rule in `src/app/globals.css`:

```css
button:not(:disabled),
summary,
[role="button"]:not([aria-disabled="true"]),
label[for] {
  cursor: pointer;
}
```

`:not(:disabled)` keeps the plain arrow on a disabled control — which now
matters, because Continue is disabled on an empty step 1. The disabled Continue
also carries `disabled:cursor-not-allowed`. `label[for]` is included because the
upload dropzone on step 3 is a `<label>` wrapping a hidden file input.

This fixes buttons app-wide, not just in the wizard.

---

## Checked

`npm run build` passes with no TypeScript errors. The page was served with
`next start` and the HTML inspected:

| Check | Result |
| ----- | ------ |
| Continue disabled on empty step 1 | yes |
| Step bars on step 1: black, grey, grey | yes |
| Step bars on step 2: green, black, grey | yes |
| Seeded `name="Customer Support"` → duplicate error renders at once | yes |
| …and Continue stays disabled, input gets `aria-invalid="true"` | yes |
| Counter reads `16/50` for that name | yes |
| `container-type` and `@container (min-width: …)` in the built CSS | yes |
| No `max-w-content` left on the wizard, configuration or appeal screens | yes |
| All three still return HTTP 200 | yes |
| `button:not(:disabled){cursor:pointer}` in the built CSS | yes |

Dragging the sidebar open and closed is the one thing HTML inspection cannot
prove — there is no browser driver installed here, so the widths above are
arithmetic, not a measurement. Please click the sidebar toggle on
`/chatbots/new`, `/chatbots/[id]/configuration` and the appeal screen and
confirm the block re-centres and the columns re-flow. A window around
1300–1400px wide shows the column change most clearly.

---

## Not changed

- `features/chatbots/components/chatbot-list.tsx` — refactored by a teammate
  (it uses `CardContent` / `CardFooter` now), so it was left alone apart from
  adding `mx-auto w-full` to its empty-state box. Its stats and card grid are
  descendants of the layout's `@container`, so they pick up the rest for free.
- `components/ui/input.tsx` — already focused with the accent.
- `--border-strong` itself. It is still black in light mode and is used by other
  components as a "selected" outline. Only the focus styles moved to the accent,
  not the token.

---

## 6. Step bar rebuilt on HeroUI Tabs

Asked for after review: use `import { Tabs } from "@heroui/react"` for the
steps on Create chatbot.

**Note on wording.** There are no tabs on that screen — the three steps were a
custom stepper. They are now a real HeroUI `Tabs` with one `Tabs.Panel` per
step, so the step bar *is* the tab bar.

### Why HeroUI is fine here

HeroUI is already a real dependency of this repo: `features/account/` and
`features/audit-log/` import from it in twelve files, and `globals.css` imports
`@heroui/styles/css`. Using it on this screen adds nothing new. The API was
copied from how the team already uses it in
`features/account/components/account-tabs.tsx`, so both screens stay
consistent.

Version in use: `@heroui/react` 3.2.6 (v3 is still beta).

### Shape

`Tabs` is a compound component built on react-aria-components:

```
Tabs                      ← wraps the whole screen, owns selectedKey
 ├─ Tabs.ListContainer
 │   └─ Tabs.List
 │       └─ Tabs.Tab × 3  ← wizard-stepper.tsx renders these
 └─ Tabs.Panel × 3        ← one per step, inside the <form>
```

`wizard-stepper.tsx` renders **only** the list. It has to sit inside the
`<Tabs>` root in `create-chatbot-wizard.tsx`, which owns `selectedKey`,
`disabledKeys` and the panels.

Each tab keeps the three-colour bar from section 2 — green done, black doing
it, grey to do.

### Steps cannot be skipped

Tabs would normally let anyone click straight to step 3. `disabledKeys` keeps
the wizard a wizard:

```tsx
const lockedSteps = useMemo(() => {
  const locked: string[] = [];
  if (!basicParsed.success) locked.push("1", "2");
  else if (!configParsed.success) locked.push("2");
  return locked;
}, [basicParsed.success, configParsed.success]);
```

A step opens once every step before it is valid, so going **back** to a
finished step is allowed and jumping **ahead** is not.

One thing to be aware of: step 2 starts valid, because
`defaultChatbotConfig` fills every required setting. So as soon as the bot name
is valid, step 3 unlocks too and the owner can click past step 2. That is
intended — there is nothing broken to fix on step 2 — but say so if the team
wants step 2 to be visited before step 3 opens.

### What this replaced

The three `{step === n && …}` conditionals are gone. `Tabs.Panel` renders only
the selected step, so the panel does the switching.

Side effect: switching steps unmounts the step you leave, so small local state
inside it resets — the half-typed starter question on step 2 and the half-typed
URL rows on step 3. Everything that matters (name, description, every setting,
the added sources) lives in `create-chatbot-wizard.tsx` and survives.

### Styling notes

HeroUI centres and pads its tabs, so each `Tabs.Tab` undoes that before our own
layout:

```
flex h-auto w-full flex-col items-start gap-4 rounded-none bg-transparent px-0 py-0 text-left
cursor-pointer hover:opacity-100
data-disabled:cursor-not-allowed data-disabled:opacity-60
```

`cursor-pointer` is set here rather than in `globals.css`, because a react-aria
tab renders as `role="tab"` and the base rule in section 5 only covers
`button`, `summary`, `[role="button"]` and `label[for]`.

### Checked

Served with `next start` and the HTML inspected:

| Check | Result |
| ----- | ------ |
| `role="tablist"` with 3 `role="tab"` children | yes |
| On load: tab 1 `data-selected="true"`, not disabled | yes |
| On load: tabs 2 and 3 `aria-disabled="true"` | yes |
| Only one `role="tabpanel"` rendered at a time | yes |
| That panel holds `#bot-name` and `#bot-description` | yes |
| Step 2 markup (`#system-instructions`) absent while on step 1 | yes |
| Seeded a valid name → tabs 2 and 3 unlock, Continue enables | yes |
| `cursor-pointer` on every tab, `cursor-not-allowed` on locked ones | yes |
| Bars still black / grey / grey on step 1 | yes |
