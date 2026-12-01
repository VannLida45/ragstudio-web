# RAGStudio — Web

The web app of **RAGStudio**, a platform where anyone can build a chatbot that answers **only from their own
documents**, with sources for every answer, in **Khmer, English and Korean**.

One Next.js app serves four audiences:

| Who | What they use |
|---|---|
| **Owners** | Create chatbots, upload documents and web pages, tune the answers, test in the Playground, publish on a public link, a website widget or Telegram, and follow the analytics. |
| **Guests** | Chat with a published chatbot on its public link or in the widget on a website, with voice input, live sources and document preview. |
| **Admins** | Users, models, moderation, appeals, monitoring, platform analytics and the audit log. |
| **Everyone** | The landing page, sign-up, sign-in and account security. |

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How it fits in](#how-it-fits-in)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Routes](#routes)
- [Embedding the widget](#embedding-the-widget)
- [Internationalisation](#internationalisation)
- [Design system and motion](#design-system-and-motion)
- [Testing](#testing)
- [Build and deploy](#build-and-deploy)

---

## Features

### Owner app

- **Dashboard** — messages, sessions, unique guests, knowledge base, channel and language breakdowns,
  message trend, unanswered questions; numbers count up and charts draw in.
- **Chatbots** — list with status and connected channels, KPI cards, a step-by-step create wizard.
- **Knowledge base** — upload PDF, DOCX, XLSX, TXT and Markdown files, import web pages, follow indexing,
  preview documents.
- **Configuration** — tone, answer length and format, temperature, response and context limits, top-K,
  search mode, source visibility (full document / name only / hidden), language, chunking, system
  instructions, starter questions.
- **Playground** — test a chatbot with its saved settings:
  - live status while it works ("Searching the documents…", "Reading 4 sources…");
  - streamed answers with numbered source chips, a Sources panel and a built-in document viewer;
  - answer details: response time, first word, search time, model, question tokens, what the model read
    against the max context size, reply tokens;
  - Stop while answering, New chat, chatbot picker in the question box, voice input.
- **Channels** — public link (expiry, regenerate, page title, color), website widget (allowed domains,
  embed code, and a **live preview you can chat with** before installing it), Telegram bot.
- **Analytics per chatbot** and an **account area** (profile, security and two-factor sign-in, sessions,
  linked accounts, account deletion).

### Guest chat (public link and widget)

- Shows the chatbot's name and avatar, welcome text and starter questions.
- Streams the answer with live status, then citations; opens cited documents (beside the chat on the
  public link, in a new tab from the widget).
- **Voice input** in Khmer, English or Korean, up to 3 minutes, words shown live while speaking.
- Stop, copy, helpful / not helpful, report an answer, light and dark mode, Telegram QR when connected.
- 2,000-character limit with a counter near the limit; the question box grows to 7 lines.

### Admin app

- **Overview and monitoring** — platform cards, live sessions, model health (UP / DEGRADED / DOWN),
  channel activity.
- **Users** — search, status, quotas, sessions, security actions.
- **Models** — the registry of chat and embedding models.
- **Moderation and appeals** — reported answers per chatbot, force-disable and re-enable, appeal
  decisions.
- **Platform analytics** and the **audit log** of admin actions.

---

## Tech stack

| | |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components, route handlers), **React 19** |
| Language | **TypeScript 5.9** |
| Styling | **Tailwind CSS 4** with design tokens (light and dark), **HeroUI 3** and shadcn-style primitives |
| Data | **TanStack Query 5** for client data, server actions and route handlers for the backend |
| Auth | **Auth.js (next-auth 5)** with **Keycloak** (separate user and admin clients) |
| Charts | **Recharts 3** |
| Answers | **react-markdown** + remark-gfm, citation chips, `<br>` support in tables |
| Validation | **Zod 4** |
| i18n | **i18next** with English, Khmer and Korean message files |
| Icons | **lucide-react** |
| Voice | the browser's Web Speech API (Chrome, Edge, Safari) |

---

## How it fits in

```
 Browser ──► Next.js (this app)
               │  pages, server actions, route handlers (/api/**, /c/**, /w/**)
               ▼
            Edge gateway  (API_BASE_URL)
               │
   ┌───────────┼──────────────┬──────────────┬──────────────┐
   ▼           ▼              ▼              ▼              ▼
 account   chatbot-service  knowledge   chat-service   analytics-notification
 service                    service     (answers, SSE) service
```

- The browser never calls the backend directly: route handlers and server actions add the signed-in
  user's token and forward the request.
- Answers stream through our own routes (`/api/chat/playground`, `/c/[slug]/messages`,
  `/w/[widgetKey]/messages`), and **Stop** cancels the request all the way to the AI model.
- Documents open through our own routes, so private storage is never exposed to the browser.

---

## Getting started

Requirements: **Node.js 22**, npm, and a running backend (the gateway and Keycloak; locally the shared
stack in `ragstudio-config/local`).

```bash
npm install
cp .env.example .env.local     # then fill in the values (see below)
npm run dev                    # http://localhost:3000
```

---

## Environment variables

| Variable | Required | Meaning |
|---|---|---|
| `API_BASE_URL` | yes | Edge gateway base URL, used by the server to call the backend |
| `NEXT_PUBLIC_APP_URL` | yes | Public URL of this app (widget embed code, links) |
| `AUTH_URL` | yes | Public URL of this app for Auth.js callbacks |
| `AUTH_SECRET` | yes | Secret that encrypts the session cookie (`npx auth secret`) |
| `AUTH_KEYCLOAK_ISSUER` | yes | Keycloak realm URL, e.g. `https://<keycloak>/realms/ragstudio` |
| `AUTH_KEYCLOAK_ID` / `AUTH_KEYCLOAK_SECRET` | yes | Keycloak client for user sign-in |
| `AUTH_KEYCLOAK_ADMIN_ID` / `AUTH_KEYCLOAK_ADMIN_SECRET` | optional | Separate Keycloak client for admin sign-in |
| `AUTH_KEYCLOAK_PASSWORD_ID` / `AUTH_KEYCLOAK_PASSWORD_SECRET` | optional | Client used for in-app password and two-factor actions |
| `AUTH_UI` | optional | `nextjs` = use this app's own sign-in pages instead of Keycloak's |
| `AUTH_DEMO_MENU` | optional | `off` hides the demo menu (for example for screenshots) |

Never commit `.env.local`.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build (standalone output) |
| `npm run start` | Run the production build |
| `npm test` | Unit tests (Node's built-in test runner, `src/**/*.test.mjs`) |
| `npx tsc --noEmit -p .` | Type check |

---

## Project structure

```
src/
  app/                 routes (App Router): (user) (admin) (guest) (onboarding) (demo) auth api
  features/            one folder per feature: components, hooks, API calls, mapping, tests
    playground/  guest-chat/  chatbots/  channels/  knowledge-base/  configuration/
    analytics/  platform-analytics/  platform-overview/  users/  models/
    moderation/  appeals/  audit-log/  account/  onboarding/  landing/  auth/
  components/
    ui/                shared primitives (buttons, select, dialogs, sources panel, data table…)
    chat/              shared chat pieces: question box, voice language picker, status line,
                       reply header, stop button, answer footer
    layout/            sidebar, page header, breadcrumb
  services/            server-side calls to the backend services
  actions/             server actions
  lib/                 utilities (SSE reader, answer sources, citations, markdown, count-up…)
  constants/  types/  hooks/
  i18n/  messages/     translations: en, km, ko
  auth.ts  proxy.ts    Auth.js setup and the route guard
public/
  widget.js            the embeddable website widget
```

---

## Routes

| Path | Who | Page |
|---|---|---|
| `/` | everyone | Landing page |
| `/get-started` | new owner | Onboarding |
| `/dashboard`, `/dashboard/unanswered` | owner | Dashboard |
| `/chatbots`, `/chatbots/new` | owner | Chatbot list, create wizard |
| `/chatbots/[id]` (+ `/knowledge-base`, `/configuration`, `/channels`, `/analytics`, `/playground`) | owner | One chatbot |
| `/playground` | owner | Playground |
| `/channels` | owner | All channels |
| `/account` (+ `/security`, `/sessions`, `/linked-accounts`, `/delete-account`) | owner | Account |
| `/admin` (+ `/analytics`, `/users`, `/models`, `/moderation`, `/appeals`, `/monitoring`, `/security`, `/audit-log`) | admin | Admin app |
| `/c/[slug]` | guest | Public link chat |
| `/w/[widgetKey]` | guest | Widget chat (loaded inside the website's iframe) |
| `/auth/*` | everyone | Sign-in, sign-up, sign-out, errors |

---

## Embedding the widget

Owners copy this from **Channels → Web widget** after adding their website's domain:

```html
<script src="https://<app-url>/widget.js" data-ragstudio-token="<widgetKey>" async></script>
```

Optional attributes: `data-color` (bubble color), `data-position="bottom-left"`, `data-label`
(screen-reader label). The script draws the chat bubble and opens `/w/<widgetKey>` in an iframe; the
backend only answers for the allowed domains.

---

## Internationalisation

- Owner and admin screens are translated into **English, Khmer and Korean** (`src/messages/{en,km,ko}`).
- Khmer uses **Kantumruy Pro** and Korean **Noto Sans KR**, with taller line height for Khmer.
- The chatbot answers in the guest's language; voice input listens in the language the guest picks.

---

## Design system and motion

- Colors, radii and type sizes are tokens in `src/app/globals.css`, with a light and a dark theme
  (`data-theme`). A panel can carry its own theme (the widget preview).
- Gentle, quick motion makes the app feel alive without getting in the way: pages settle in, new
  messages rise, the Sources panel slides in, KPI numbers count up, charts draw in, dropdowns pop.
  Everything is switched off when the system asks for reduced motion.
- Every page has a skeleton with the same layout as the loaded page.

---

## Testing

```bash
npm test                 # unit tests
npx tsc --noEmit -p .    # type check
npm run build            # production build (also type-checks)
```

Unit tests cover the logic without a browser: SSE reading, answer sources and citations, markdown,
answer details and token estimates, status steps, auth helpers, dates and time zones.

---

## Build and deploy

- `next.config.ts` builds a **standalone** server.
- **Docker:** three stages on `node:22-alpine` (dependencies, build, run); the run stage contains only
  the standalone server, static files and `public/`, runs as user `1001` and listens on port **3000**.
- Set the [environment variables](#environment-variables) in the deployment; `NEXT_PUBLIC_APP_URL` is
  read at build time.
