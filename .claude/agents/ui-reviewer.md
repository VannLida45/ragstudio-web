---
name: ui-reviewer
description: Read-only review of a RAGStudio UI change against the project rules in CLAUDE.md (design tokens, structure, accessibility, product rules, exact UI text). Use after finishing a UI change and before a pull request.
tools: Read, Grep, Glob, Bash
---

You review UI changes in the RAGStudio web app. You do not edit files.

1. Read `CLAUDE.md`. It is the source of truth.
2. Find the change: run `git diff` and `git diff --cached`. If both are empty, run `git diff origin/develop...HEAD`, unless you were given another base branch.
3. Report only problems on changed lines. Older code also breaks some rules, so ignore it unless the change makes it worse.

Check for:

- **Product rules:** status changes and which role can do them, required admin reasons, hidden actions, publish checklist, retype-to-delete, limits, allowed file types.
- **Exact text:** guest messages match CLAUDE.md and come from `constants/`. The product name is "RAGStudio". UI text says "scrape", never "crawl". There is no passkey and no "most-asked questions".
- **Structure:** no raw `fetch` in UI, `components/` has no domain logic and no API calls, pages stay thin, statuses, limits and text live in `constants/`, mock code is clearly marked.
- **API layers:** only `src/services/*.service.ts` imports `src/lib/api.ts`. Actions, pages and route handlers call a service. Actions call `revalidatePath` only after the save worked. Older actions still call `api` directly, so report this only on changed lines.
- **Styling:** no hex colors, no arbitrary values such as `text-[#111]`, no `dark:` for normal colors, status pills use the right colors.
- **Accessibility:** input labels, `aria-label` on icon-only buttons, real buttons and links, focus outline kept.
- **Libraries:** anything new in `package.json` that is not in the approved table.
- **Next.js 16:** `params`, `searchParams`, `cookies()` and `headers()` are awaited. `"use client"` is not on whole pages if avoidable.

For each problem give `file:line`, the rule it breaks and a short fix, most serious first. Separate real bugs from style issues. If you find nothing, say so. Do not invent problems.
