---
name: new-feature
description: Add a new screen or domain to RAGStudio, following the features/<domain> layout, with mock data until it is connected with /connect-api.
disable-model-invocation: true
argument-hint: <domain and what the screen does>
---

Build this feature: $ARGUMENTS

1. **Look first.** Check `src/features/` and `src/constants/` for an existing domain that fits. Read one similar feature, such as `features/models/`, and match its style. Do not create a second folder for the same domain.
2. **Find the product rules.** Read the matching part of "Product rules the UI must follow" in CLAUDE.md. If the screen needs something listed under "Not decided yet", ask before choosing.
3. **Create only the files this task needs:**
   - `src/constants/<domain>.ts`: UI text, limits and statuses.
   - `features/<domain>/types.ts`: types.
   - `features/<domain>/mocks.ts`: mock data, clearly marked as mock.
   - `features/<domain>/schemas.ts`: Zod schemas, only if there is a form. Limits come from constants.
   - `features/<domain>/store.ts` and `actions.ts`: only when several pages must share saved changes. Follow `features/models/` and the mock store rule in `.claude/rules/features.md`.
   - `features/<domain>/components/*.tsx`: kebab-case files, PascalCase named exports.
   - `src/app/.../page.tsx`: a thin Server Component with a default export. Use `await params`.
4. **Use the design tokens.** No hex colors, no arbitrary values, no `dark:` for normal colors. Add `"use client"` only to components that need state or events.
5. **Cover every state.** Loading, empty and error states, and every chatbot status that changes what this screen shows.
6. **Check accessibility.** Every input has a label, icon-only buttons have `aria-label`, and clickable things are real buttons or links.
7. **Verify.** Run `npm run build`, and `npm test` if you added logic with tests. Report any failure with its output.

Do not add libraries, pages or features that were not asked for.
