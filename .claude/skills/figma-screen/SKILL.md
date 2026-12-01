---
name: figma-screen
description: Build or update a RAGStudio screen from a Figma link, using project tokens, components and the features/<domain> layout.
disable-model-invocation: true
argument-hint: <figma link> <what to build>
---

Build this from Figma: $ARGUMENTS

If there is no figma.com link with a node id, ask for one and stop.

1. **Read the design.** Load the `figma:figma-design-to-code` skill before calling `get_design_context`, and follow it. Treat the Figma code as a reference, not code to paste.
2. **Find where it belongs.** Look for an existing domain in `src/features/` and read its `README.md` if it has one. For a new domain, follow the steps in `.claude/skills/new-feature/SKILL.md`.
3. **Reuse what exists.** Check `src/components/ui/` and the domain's `components/` first. If a shared component is missing, say so and use `/add-ui-component`.
4. **Translate the styles.** Never copy hex colors or pixel values from Figma. Map them to the tokens in Styling in CLAUDE.md, such as `text-ink`, `bg-card` and `rounded-card`. If no token is close, ask before adding one.
5. **Build from the light design.** Figma is light only, and tokens handle dark mode. Do not add `dark:` for normal colors.
6. **Product rules win.** Compare the design with "Product rules the UI must follow" in CLAUDE.md. If they disagree, such as a button a role must not have or the word "crawl", follow CLAUDE.md and list the difference in your report. Do not guess silently.
7. **Add what Figma leaves out.** Loading, empty and error states, labels and `aria-label`s, keyboard focus and phone width.
8. **Use mock data.** Follow `.claude/rules/features.md`. Do not build a real API call here. Use `/connect-api` for that afterwards.
9. **Verify.** Run `npm run build`. If a browser is available, compare the result with `get_screenshot`. Otherwise say it was not checked visually.

Report what was built, what differs from Figma and why.
