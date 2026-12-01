---
name: add-ui-component
description: Add a shadcn/ui component to src/components/ui and restyle it with RAGStudio design tokens.
disable-model-invocation: true
argument-hint: <component name, such as tabs or popover>
---

Add this component: $ARGUMENTS

1. **Check first.** Look in `src/components/ui/` for this component or one that already does the job. If it exists, stop and say so. Do not overwrite an existing file.
2. **Add it.** Run `npx shadcn@latest add <name>`. The `shadcn` package is not installed on purpose, so do not add it to `package.json`. If it asks to overwrite a file, say no.
3. **Check what it changed.** Run `git status` and `git diff`.
   - Keep only the new component file and the packages it really needs.
   - Undo any changes it made to `src/app/globals.css` or to other components.
   - If it added a package that is not already in `package.json` and not in the CLAUDE.md library table, ask before keeping it.
4. **Restyle it.** Follow `.claude/rules/shadcn-components.md` and Styling in CLAUDE.md:
   - Swap default classes such as `bg-primary`, `text-muted-foreground`, `rounded-md` and `shadow-md` for our tokens.
   - Use `bg-subtle` for hover, not `bg-accent`.
   - No hex colors, no arbitrary values and no `dark:` for normal colors. Tokens handle dark mode.
   - Keep the focus outline.
5. **Match our files.** Use a kebab-case file name and named exports, and keep `"use client"` only if it is needed. Add a comment at the top in the style of `checkbox.tsx`: `// shadcn/ui Checkbox (Radix), restyled with our tokens.`
6. **Keep it generic.** No chatbot or document knowledge, and no API calls.
7. **Verify.** Run `npm run build`. Say whether it was checked in a browser in light and dark mode.
