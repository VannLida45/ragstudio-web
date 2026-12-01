---
paths:
  - "src/features/**"
  - "src/services/**"
  - "src/actions/**"
  - "src/constants/**"
---

# Feature folders: how the code works today

CLAUDE.md describes the agreed target. This file describes the current code, so new work matches it.

- **The API is ready on dev, and the owner screens are connected.** Still on mock data: the admin screens, the appeal records and the dashboard. Mocks live in `features/<domain>/mocks.ts`. Use `/connect-api` to connect a screen, one at a time. Endpoints are in `docs/frontend-api-guide.md`.
- **Mark mock code.** `api.ts` files that return mocks start with a comment like `// MOCK: these return mock data. Replace with calls through the lib/ client when this screen is connected.`
- **Mock stores.** When several pages must share saved changes, a domain has `store.ts` and `actions.ts` (see `features/models/`). `store.ts` starts with a `// MOCK STORE:` comment, reads and writes one JSON file in `.data/`, and starts from `mocks.ts` when that file is missing. It is server side only, so never import it from a `"use client"` file. `actions.ts` starts with `"use server"`, calls the store, then calls `revalidatePath` for every page that shows the data. Both get replaced by Gateway calls later. Do not add them to a screen that only reads mock data.
- **`.data/` files are tracked by Git, and using the app changes them.** Do not commit local test data in them unless the task is to change the starting data.
- **Where API code goes.** Every API call, for every HTTP verb, goes in `src/services/<name>.service.ts`. Only services import `src/lib/api.ts`. Server actions in `src/actions/<name>.action.ts` call a service, catch the error and call `revalidatePath`. Route handlers call services too. The actions written before this rule still call `api` directly. Move those calls into services when you change that action. Mock `api.ts` and `actions.ts` files stay in `features/<domain>/` until their screen is connected. Do not move them as a side effect of another task.
- **API client.** Services make every backend call with `api` from `src/lib/api.ts` (`api.get`, `api.post`, `api.put`, `api.patch`, `api.delete`). It only works on the server, so never import it from a `"use client"` file. Streaming answers use `streamPost` from the same file, called in a service, which a route handler calls.
- **TanStack Query** is installed and its provider is `components/layout/query-provider.tsx`. Use it only for data that changes on screen while the page is open (document indexing is the one case today), and add the provider to that screen's layout, never the root one.
- **Moving from mocks to the real API.** Replace mocks one screen at a time. Do not add an env flag to switch between them. Demo mode stays as it is.
- **Text and limits** go in `src/constants/<domain>.ts`. UI text sits in a `<DOMAIN>_COPY` object, such as `MODELS_COPY`. Limits are named constants, such as `MODEL_NAME_MAX`. Schemas and components import them. Exception: the sidebars and the owner pages are translated, so their text is in `src/messages/` (see "UI language" in CLAUDE.md). Constants keep only limits, lists of values and tone maps there.
- **Types** go in `features/<domain>/types.ts`, or in `src/types/` when more than one domain uses them.
- **Tests** are `*.test.mjs` files that run with `npm test` (Node's built-in test runner). See `features/knowledge-base/tests/` for an example. Test pure logic such as validators and formatters.
- **Feature READMEs.** Some domains have a `README.md` saying what is built and what is not. If you change that behaviour, update the README.
