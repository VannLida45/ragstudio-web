# Web Work Plan

Who connects and checks each part of the web app. Three people: **Dara** (frontend lead), **Sreypich**, and **Lida** (also on the iOS team, so she has the smallest part).

Tick a box when it is done and merged. When the backend adds, renames or removes something, update this file and `docs/frontend-api-guide.md` in a small PR.

## How to work

- **One screen, one branch, one PR.** For example `feature/connect-admin-users`.
- **Connect a screen:** run `/connect-api <screen>`. It reads Swagger and stops to ask if the guide, Swagger and the screen differ.
- **Check a screen that is already connected:** see "How to check" below.
- **Before a PR:** run `/pre-pr`. The other person reviews it.
- **Every morning:** `git pull origin develop`, then `npm install`.
- **Only services call the API.** Actions call services. See section 4 of the guide.

## How to check a screen that is already connected

The developer who built these has moved to another part, so check them before building on them:

1. Sign in with Keycloak and open the screen. The data must come from the dev API, not mocks.
2. Compare the fields with Swagger. Report anything that is missing or named differently.
3. Try every button: loading, empty and error states, and the product rules in `CLAUDE.md`.
4. Look for leftover `// MOCK:` code and actions that call `api` directly. Move those calls into services.
5. Write down bugs in the "Notes" line, then fix them in their own PR.

## File owners

| Files | Owner |
|---|---|
| Admin services and actions, named `admin-*.service.ts` and `admin-*.action.ts` | Dara |
| `document`, `chat` and guest chat services, actions and routes | Dara |
| `account`, `chatbot`, `channel`, `model` and `appeal` services and actions | Sreypich |
| `analytics` and `report` services and actions, and the analytics and dashboard screens | Lida |
| Shared files: `CLAUDE.md`, `docs/`, `src/lib/api.ts`, `src/types/`, `src/proxy.ts` | Tell the other person before editing |

## Dara

### Check (already connected)

- [ ] **Knowledge base** (`/chatbots/[chatbotId]/knowledge-base`): list, upload, replace, rename, delete, retry and refresh documents (7)
- [ ] **Web import** (scrape jobs): start, get and import (3)
- [ ] **Playground** (`/playground`, `/chatbots/[chatbotId]/playground`): `POST /api/chat/playground`, streaming (1)
- [ ] **Guest chat** (`/c/[slug]`, `/w/[widgetKey]`): session, messages (streaming), feedback and reports (4)
- [ ] Move the calls in `src/actions/document.action.ts` into `document.service.ts`

Notes:

### Connect (still mock)

- [x] **Audit log** (`/admin/audit-log`): `GET /api/admin/audit-logs` (1)
- [ ] **Users and quota** (`/admin/users`, `/admin/users/[userId]`): list, get, suspend, reactivate, logout, reset MFA, set quota, get and set the default quota (9)
- [ ] **Models** (`/admin/models`): list, add, edit, remove, enable, disable, make default, make fallback (8)
- [ ] **Admin appeals** (`/admin/appeals`, `/admin/appeals/[appealId]`): list, approve, reject (3)
- [ ] **Moderation** (`/admin/moderation`, `/admin/moderation/[chatbotId]`): list chatbots, disable, re-enable (3). Reports list and get (2) are **blocked**: the gateway returns 404
- [ ] **Platform analytics and overview** (`/admin/analytics`, `/admin`): cards, trends, token usage by model, top users (4)
- [ ] **Monitoring and security** (`/admin/monitoring`, `/admin/security`): **blocked**, no endpoint in the guide

Notes:

### Lead work

- [ ] Ask the backend the questions below and write the answers here
- [ ] Keep `docs/frontend-api-guide.md` up to date
- [ ] Review Sreypich's PRs

## Sreypich

### Check (already connected)

- [ ] **Chatbots** (`/chatbots`, `/chatbots/[chatbotId]`): list, create, get, rename, delete, publish, pause, resume (8)
- [ ] **New chatbot** (`/chatbots/new`): it still has some mock data, so find what is left
- [ ] **Configuration** (`/chatbots/[chatbotId]/configuration`): get and save the configuration (2), and the models list `GET /api/models` (1)
- [ ] **Starter questions**: list, add, edit, delete (4)
- [ ] **Channels** (`/channels`, `/chatbots/[chatbotId]/channels`): get all, public link (generate, enable or disable), widget, Telegram (connect and disconnect) (6)
- [ ] **Account** (`/account`, `/account/delete-account`): get, update, delete, restore (4). The profile and delete screens still have some mock parts
- [ ] Move the calls in `account.action.ts`, `chatbot.action.ts` and `channel.action.ts` into their services

Notes:

### Connect (still mock)

- [ ] **Owner appeal**: list and submit (2). There is no `appeal/` page yet, so find where the appeal screen lives first
- [ ] **Profile photo** (`/account`): get, upload or change, remove `/api/account/me/avatar` (3). New endpoints, so check in Swagger how the upload is sent
- [ ] **Starter question order** (configuration): `PUT .../starter-questions/order` (1)
- [ ] **Alert settings** (account), only if the web shows them: get and set preferences (2)

Notes:

## Lida

She is already working on the owner analytics page, so she owns everything about analytics on the user side.

### Check (already connected)

- [ ] **Owner analytics** (`/chatbots/[chatbotId]/analytics`): overview, trends, channels (3). Some tabs still have mock parts, so list what is left

Notes:

### Connect (still mock)

- [ ] **Unanswered questions** (`/dashboard/unanswered`, analytics): `GET .../questions/unanswered` (1). Do not build most-asked questions, because the product rules do not allow it
- [ ] **Reported answers** (analytics "Answer quality" tab): list, get, resolve, dismiss (4)
- [ ] **Dashboard** (`/dashboard`): **blocked** until the backend says which data it uses

Notes:

## Ask the backend

| Question | Blocks | Answer |
|---|---|---|
| When will the moderation reports endpoints work? | Admin moderation | |
| Is there an endpoint for monitoring and admin security? | 2 admin pages | |
| Is there an endpoint to read a document's file content? | Guest document viewer, knowledge base preview | |
| Do account sessions, security and linked accounts come from Keycloak or an API? | 3 account pages | |
| Does the dashboard have its own endpoint, or does it combine others? | Dashboard | |
| Are notification devices for mobile only? | Probably the mobile team | |

## Not web work

- `/demo/*` pages: demo mode stays as it is.
- `POST` and `DELETE /api/notifications/devices`: push notifications, most likely for the mobile apps.
- Sign in, sign up and MFA pages: Keycloak shows these.
