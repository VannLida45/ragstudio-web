# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# RAGStudio — Web UI

Next.js web app for RAGStudio: users build chatbots that answer **only from their own documents**, with **citations**. This repo is the web UI only. The backend is Spring Boot (behind a Spring Cloud Gateway), and the AI engine is a separate FastAPI service.

Write in simple English in comments and docs. Keep changes small. Do not add features, pages or libraries that were not asked for. Product name in UI text is always **RAGStudio** (one word).

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # also checks types
npm test         # runs src/**/*.test.mjs with Node's test runner
npm run lint     # ESLint (next build no longer runs lint) — NOT SET UP YET, see below
```

- Node.js **20.9 or newer** (Next.js 16 minimum).
- Package manager is **npm**. Never use pnpm or yarn, and never commit another lock file.
- If Turbopack crashes ("memory allocation failed"), delete `.next` and run again, or use `npx next dev --webpack`.
- Before you finish a task, run `npm run build` and fix all errors. Also run `npm run lint` once ESLint is set up (there is no `lint` script or ESLint config yet; do not add one unless asked).

## Stack

- Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4.
- Approved libraries (team agreed, use these, do not replace them):

| Need               | Library                                              |
| ------------------ | ---------------------------------------------------- |
| UI primitives      | shadcn/ui (in `components/ui/`)                      |
| Icons              | `lucide-react`                                       |
| Server data        | TanStack Query                                       |
| Forms + validation | React Hook Form + Zod                                |
| Charts             | Recharts                                             |
| Answer text        | react-markdown                                       |
| Document preview   | react-pdf (PDF), docx-preview (DOCX), SheetJS (XLSX) |
| File upload        | react-dropzone                                       |
| Auth               | Auth.js with Keycloak (separate task, see Auth)      |
| UI translations    | i18next (through `src/i18n/`)                        |

- **Ask before adding any library not in this table.**
- The table and the Structure section below are the **agreed target**, not the current state. Most of these libraries are not installed yet, and some folders and files (`lib/` client, `constants/`, `icon.svg`) do not exist yet. Install a library only when the task you are doing needs it, and create a file only when the task needs it. Do not set up the whole stack as a side effect of an unrelated task.

Next.js 16 notes:

- This version has breaking changes (see `AGENTS.md`). If you are not sure about a Next.js API, read the guide in `node_modules/next/dist/docs/` before writing code.
- Route guard file is `src/proxy.ts` (not `middleware.ts`). The exported function is named `proxy`. It runs on the Node.js runtime.
- `params` and `searchParams` are Promises: `const { chatbotId } = await params;`
- `cookies()` and `headers()` are async too: `const cookieStore = await cookies();`
- Pages are Server Components by default. Add `"use client"` only to the component that needs state or events, not to whole pages if avoidable.

## Structure

```
src/
  proxy.ts                     route guard (filled by the auth task) + widget frame header
  app/
    layout.tsx                 fonts + theme script only
    globals.css                ALL design tokens (colors, type, radius, shadows)
    page.tsx                   landing page
    not-found.tsx
    icon.svg                   favicon
    (user)/                    owner pages, user sidebar layout
      dashboard/  account/
      chatbots/  new/  [chatbotId]/
        layout.tsx             bot header + tab bar
        page.tsx               Overview
        knowledge-base/ configuration/ playground/ channels/ analytics/ appeal/
    (admin)/admin/             admin pages, admin sidebar layout
      users/[userId]/ models/ moderation/[chatbotId]/ appeals/[appealId]/
      monitoring/ audit-log/ analytics/
    (guest)/                   no sidebar, no header
      c/[slug]/                public link chat
      w/[widgetKey]/           chat inside the web widget iframe
  components/
    ui/                        reusable UI with NO domain knowledge (shadcn/ui + our own: Button, Input, ThemeToggle)
    layout/                    Navbar, Footer, sidebars
    icons/                     custom SVG icons as components (logo, file-type badges)
  services/<name>.service.ts   every API call for one backend area (the only code that uses the client in lib/)
  actions/<name>.action.ts     server actions for forms and buttons. They call services, never the API directly
  features/<domain>/           screens and logic for one domain:
    types.ts                   types for this domain
    hooks.ts                   TanStack Query hooks (useChatbots, useUploadDocument, ...)
    schemas.ts                 Zod schemas (limits come from constants/)
    components/                screen components for this domain
  hooks/  lib/  types/  constants/
public/
  images/  logos/              static images, served at /images/…, /logos/…
```

Rules:

- `components/` never calls the API and knows nothing about chatbots, documents, etc.
- `features/<domain>/` holds domain logic (e.g. `features/knowledge-base/` = upload box, document list).
- New API code goes in `services/` and `actions/`. Only services call `lib/api.ts`. Actions and route handlers call services. Older `features/<domain>/api.ts` and `actions.ts` files move there when their screen is connected. Do not move them as a side effect of another task.
- Pages in `app/` stay thin: they are Server Components that place feature components on the screen.
- Data loading: Server Components load the first page data with server-side `fetch` through a service. Use TanStack Query hooks from `features/<domain>/hooks.ts` only for client data that changes on screen. Those hooks call our own route handlers. Saving uses server actions.
- Forms: React Hook Form + the Zod schema from `features/<domain>/schemas.ts`.
- Statuses, limits and fixed messages live in `constants/`. Never hard-code them in components or schemas.
- File names: kebab-case (`chatbot-card.tsx`). Components: PascalCase, named exports. Pages and layouts: default export.

## Styling

All tokens are in `src/app/globals.css`. **Use the Tailwind classes below. Never write hex colors or arbitrary values like `text-[#111]` or `rounded-[28px]` in components.**

| Use           | Classes                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backgrounds   | `bg-page` (app), `bg-card` (cards), `bg-subtle` (table head, hover), `bg-muted` (chips), `bg-disabled`, `bg-skeleton` (loading)                                   |
| Inverse block | `bg-inverse` + `text-on-inverse` (black in light, white in dark: primary button, chat user bubble)                                                                |
| Text          | `text-ink` (headings), `text-ink-body`, `text-ink-secondary`, `text-ink-muted`, `text-ink-disabled`                                                               |
| Borders       | `border-line`, `border-line-strong` (focus/selected), `border-line-dashed` (dropzone)                                                                             |
| Accent        | `text-accent`, `bg-accent-tint`                                                                                                                                   |
| Status        | `bg-success-tint text-success-text`, same for `warning`, `danger`, `info`, `neutral`                                                                              |
| Type          | `text-display` (landing hero), `text-h1`…`text-h5`, `text-s1` (card title), `text-s2`, `text-p1`…`text-p4`, `text-c1`…`text-c3`, `text-eyebrow`, `text-btn-sm/md` |
| Radius        | `rounded-xs` 4, `rounded-tag` 8, `rounded-small` 12, `rounded-input` 16, `rounded-card-sm` 20, `rounded-card` 28, `rounded-pill`                                  |
| Shadow        | `shadow-subtle` (cards), `shadow-elevated` (dropdowns), `shadow-modal`                                                                                            |
| Width         | `max-w-content` (1200px page container)                                                                                                                           |

- Fonts: **Gabarito** (UI, `font-sans`), **Geist Mono** (`font-mono`: eyebrows, ids, code), **Kantumruy Pro** (Khmer, `font-khmer` or `lang="km"`), **Noto Sans KR** (Korean, `lang="ko"`).
- Default body text is `text-p3` (14px).
- **Light and dark mode** are set with `data-theme` on `<html>`. Tokens switch automatically, so do not add `dark:` variants for normal colors. Figma is light only: build from the light design and let the tokens handle dark mode.
- New token: add the variable to `:root` **and** `[data-theme="dark"]`, then map it in `@theme inline`. Without the `@theme` mapping no Tailwind class is generated.
- shadcn/ui components: after adding one, replace its default classes (`bg-primary`, `text-muted-foreground`, `rounded-md`, ...) with our tokens before committing.

Chatbot status → pill colors:

| Status   | Colors  |
| -------- | ------- |
| ACTIVE   | success |
| PAUSED   | warning |
| DISABLED | danger  |
| PENDING  | info    |
| DRAFT    | neutral |

## Auth

- Sign in, sign up, MFA and forgot password are **Keycloak pages (custom theme)**, not Next.js pages. Do not build `/login` or `(auth)` pages.
- Roles: `user` and `admin`. `/admin/*` is admin-only; `/c/*` and `/w/*` are public.
- Auth.js + the Keycloak callback route are a separate task. Do not add them unless asked.
- No passkey anywhere. MFA is TOTP only.

## API

- Only the **Next.js server** calls the **Spring Gateway**. The browser never calls the Gateway or the AI engine directly.
- All calls go through one client in `lib/`, and only `services/<name>.service.ts` uses it, for every HTTP verb. `actions/<name>.action.ts` calls a service, then `revalidatePath`. No raw `fetch` inside UI components.
- The API is ready on dev. Endpoints are in `docs/frontend-api-guide.md`, and field details are in Swagger. Use `/connect-api` to connect a screen.
- The backend can change during development. If the guide, Swagger or what a developer gave you differ, ask the user to confirm before writing code.
- Admin screens: also read `docs/frontend-answers.md` (the backend's answers, and our "Frontend decisions", which win where they differ) and `docs/admin-backend-gaps.md` (what the backend still has to add).
- Screens that are not connected yet keep clearly marked mock data.

## Product rules the UI must follow

Chatbot status:

- Statuses: DRAFT, PENDING, ACTIVE, PAUSED, DISABLED.
- System (not a button): DRAFT → PENDING when the first document is READY. Back to DRAFT when the last document is deleted.
- Owner: Publish (PENDING → ACTIVE), Pause (ACTIVE → PAUSED), Resume (PAUSED → ACTIVE).
- Admin: Disable (from ACTIVE or PAUSED only; hide it for DRAFT and PENDING) and Re-enable (DISABLED → **PAUSED**). Admins never pause.
- Appeal approved → chatbot goes to **PAUSED** (owner resumes it).
- DISABLED: owner can still edit documents and settings, but cannot publish or resume. One pending appeal at a time (max 500 chars). After a rejection the owner can send a new one.
- Publish checklist: at least 1 READY document, a model selected, at least 1 channel.

Admin actions:

- Reason is **required** for: disable, re-enable, reject appeal, suspend user, reset MFA, force logout and set quota. It is **optional** for approve appeal. Every reason is saved in the audit log.
- Admin cannot disable or remove a model while it is the default or the system fallback.

Configuration:

- Owner picks the chat model only. There is no per-chatbot fallback model.
- Embedding model is chosen at creation and **can never be changed** (show it read-only afterwards).
- Changing chunk size or overlap needs a confirm dialog. It re-indexes all documents.

Playground:

- Not available for DRAFT or DISABLED. Uses saved settings only (no model switch, no compare). Answers cannot be reported.
- Counts as its own channel in analytics.

Knowledge base:

- Files: PDF, DOCX, TXT, MD, XLSX, max 20 MB each. Web import: 1–10 links, one link = one page (no crawling, never write "crawl" in UI text; use "scrape").
- Upload is blocked when storage is full ("storage limit reached").
- Duplicate (same name or content, or same URL): ask **Replace** or **Skip**.
- Document status: QUEUED, PROCESSING, READY, FAILED (show reason + retry).

Limits and language:

- Bot name 50 chars, description 200, starter questions max 4, custom tone 300. Default quota 5 bots / 5 GB, warning at 80%.
- Languages: Khmer, English, Korean (auto-detect by default).

Channels and sources:

- Channels: public link, web widget, Telegram only.
- Source visibility: Full document, Name only (default), Hidden.
- Opening a source: public link → built-in Document Viewer. Web widget and Telegram → new browser tab.

Analytics:

- Unanswered questions, helpful / not helpful, reported answers (owner can resolve or dismiss). No "most-asked questions".

Destructive actions:

- Delete chatbot: retype the bot name. Delete account: retype the email.

Guest messages (exact text, keep from `constants/`):

- Not found: "Sorry, I couldn't find that in my knowledge base."
- Paused: "This assistant is temporarily unavailable"
- Disabled: "This chatbot has been disabled"
- Deleted / owner removed: "This chatbot is no longer available"

## Widget page

`(guest)/w/[widgetKey]` is shown inside an iframe on other websites.

- Never add `X-Frame-Options: DENY` globally in `next.config.ts`.
- Its `Content-Security-Policy: frame-ancestors` comes from that chatbot's allowed-domains list, so it is set **per request** in `src/proxy.ts` (not as a static header in `next.config.ts`):
  - For `/w/*` requests, get the allowed domains for the `widgetKey` from the Gateway and set `frame-ancestors` to those domains.
  - If the lookup fails or the widget is disabled, set `frame-ancestors 'none'`.
  - Until the Gateway endpoint exists, use clearly marked mock domains.
- The embed script that customers paste (built with Vite) is a separate package. This repo only serves the iframe page.

## Assets

- UI icons: `lucide-react`. Custom icons: `src/components/icons/*.tsx` using `currentColor`.
- Images: `public/images/`, logos: `public/logos/`, shown with `next/image`. Prefer SVG for logos, WebP/PNG for photos.
- Remote images (e.g. avatars from the Gateway): add them to `images.remotePatterns` in `next.config.ts`. Do not use `images.domains`. Next.js 16 blocks private-network IPs by default.
- Never put user-uploaded documents in `public/`.

## Decided conventions

- **Mock data:** the app runs without the backend by default. Every API call is answered by the mock backend in `src/lib/mock-api/` (`API_MOCK=off` uses the real backend), and sign in uses the demo screens (`AUTH_UI=keycloak` uses Keycloak). When you add an API call, add its path to `src/lib/mock-api/index.ts` too.
- **Environment variables:** the base URL is `API_BASE_URL`, and it is server only. Use the dev URL until the team moves to prod. `.env.example` lists the variables.
- **API errors:** error responses include an `errorCode`, such as `CHATBOT_NOT_FOUND`. The `lib/` client and error screens use it.
- **Days and times:** the API sends times in UTC. Show them in the time zone of the viewer's computer (for our admins today, `Asia/Phnom_Penh`, UTC+7). Read it in the browser with `Intl.DateTimeFormat().resolvedOptions().timeZone`. Never add a fixed +7.
  - **Single times** (`createdAt`, `lastLoginAt`, ...) and **filters that send date-times** (such as the audit log `from`/`to`): convert them in the frontend using that time zone.
  - **Daily totals the backend counts** (admin analytics `cards`, `trends`, `channels`, `top-users`, `users`, `chatbots`, `token-usage/models`): send the viewer's time zone as the `timezone` query parameter, and compute `from`/`to` as days in that zone. The browser saves its zone in the `tz` cookie (`components/layout/time-zone-cookie.tsx`); server code reads it with `getViewerTimeZone()` (`lib/viewer-time-zone.ts`) and gets today with `zoneToday()` (`lib/zone-day.ts`). Show no "(UTC)" label on these. Two numbers are still UTC days, so they keep the "(UTC)" label: active users, and the chat service's "today" sessions.
- **Missing backend data:** when a part of the UI has no endpoint or field yet, keep the UI and show `NO_API_DATA` ("XXX") from `constants/`. Never show mock numbers there. A chart or list shows its empty frame with "XXX" in the middle. Mark the code with `// NO-API: waiting for <METHOD path or field>`, so a search finds every place. Do not remove that UI unless the user asks.

- **UI language:** the user picks English, Khmer or Korean on the Profile tab. It is saved on the account and in the `NEXT_LOCALE` cookie (i18next, no language in the URL, see `src/i18n/`). Without a cookie the browser language is used, then English.
  - **The sidebars and every owner page (`(user)/`) are translated.** Admin pages and guest pages (`/c/*`, `/w/*`) stay English. Ask before translating one of those. The language provider is in the `(user)` and `(admin)` layouts only, so a component that guest pages also use must not call `useTranslations`; it takes its text through props with English defaults.
  - Their text lives in `src/messages/<locale>/<namespace>.json` (`en`, `km`, `ko`): `layout` (sidebars), `common` (shared words such as Save and Cancel, chatbot status), `analytics` (dashboard), `account`, `chatbots`, `knowledgeBase`, `configuration`, `playground`, `channels` and `appeals`. A new file is also added to `src/messages/index.ts`. English decides which keys exist; a key missing in `km`/`ko` shows English. Every new key goes in all three files. Keys are type-checked.
  - Read text with `useTranslations("<namespace>")` from `@/i18n/client` in client components, or `await getTranslations("<namespace>")` from `@/i18n/server` in async server code. Components never import `i18next` directly.
  - Message format is i18next: values are `{{name}}`, numbers are `{{count, number}}`, and a plural text has two keys, `key_one` and `key_other` (Khmer and Korean only need `key_other`). Code asks for `key` and passes `count`.
  - `<html lang>` stays `en`. The translated parts set their own `lang`, which picks the Khmer font (Kantumruy Pro) or the Korean font (Noto Sans KR).
  - Shared `components/ui` parts keep their English defaults and take optional labels (for example `TablePagination` `labels`), so a translated screen passes its own text.
  - Do not translate API data (names, documents, answers, logs) or "RAGStudio".

## Not decided yet (team: fill these in)

Until a line below is filled in, ask before choosing a convention for it.

- **Git workflow:** TODO: branch names, commit message style, pull request rules.

## Accessibility

- Every input has a `<label>` (use `sr-only` if hidden). Icon-only buttons have `aria-label`.
- Use real `<button>` and `<a>`/`<Link>`, not clickable `<div>`s.
- Keep the focus outline (do not remove `:focus-visible`).
