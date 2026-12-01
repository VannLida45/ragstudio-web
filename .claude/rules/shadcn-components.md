---
paths:
  - "src/components/ui/**"
---

# Adding or changing shadcn/ui components

- The `shadcn` package is not installed. To add a component, use `/add-ui-component` or `npx shadcn@latest add <name>`. Do not add `shadcn` back to `package.json`.
- After adding a component, replace its default classes with our tokens (see Styling in CLAUDE.md).
- `--accent` and `--muted` are our own tokens (purple accent, chip grey), not shadcn's. Change shadcn's `bg-accent` hover to `bg-subtle`.
- Other shadcn colour names (`bg-background`, `bg-sidebar`, ...) are mapped to our tokens in section 1b of `src/app/globals.css`. If a name is missing, point it at one of our tokens there. Never put a hex value in that section.
- Components here know nothing about chatbots, documents or other domains, and never call the API.
