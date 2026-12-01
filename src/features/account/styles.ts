// Class names shared by the account screens, passed to <Button> / <Input> as className.
// (The shared Button still has shadcn default styles, so the look is set here.)

const btn = "rounded-pill text-btn-sm h-10 px-5 gap-2 disabled:opacity-50";

export const buttonStyles = {
  primary: `${btn} bg-inverse text-on-inverse hover:bg-inverse/90`,
  outline: `${btn} border border-line bg-card text-ink shadow-none hover:bg-subtle hover:text-ink`,
  danger: `${btn} bg-danger text-on-danger hover:bg-danger/90`,
  dangerOutline: `${btn} border border-danger-text/30 bg-card text-danger-text shadow-none hover:bg-danger-tint hover:text-danger-text`,
} as const;

// Round X in pop-ups, same look as the Models, Users and Audit log pop-ups.
export const closeButtonStyles =
  "border-line bg-muted text-ink hover:bg-subtle rounded-pill top-8 right-8 size-10 border";

export const inputStyles =
  "rounded-input border-line bg-card text-p1 md:text-p1 text-ink placeholder:text-ink-muted h-12 px-4 shadow-none focus-visible:border-line-strong focus-visible:ring-0 read-only:bg-subtle read-only:text-ink-secondary aria-invalid:border-danger-text";

// For the HeroUI <Card>. `block gap-0` turns off its flex column, so children keep their own margins.
export const cardStyles =
  "bg-card rounded-card-sm border-line shadow-subtle block gap-0 border p-7";

/** Small uppercase pill used for ON / OFF / VERIFIED / CURRENT ... */
export const pillStyles =
  "border border-current/30 font-mono tracking-wider uppercase";
