// Class names for the HeroUI parts on the channels screen, so they use our tokens.
// font-bold: HeroUI's font-medium would win over the weight built into text-btn-sm.

const btn =
  "rounded-pill text-btn-sm h-10 gap-2 px-5 font-bold shadow-none transition-opacity hover:opacity-90 data-[disabled]:opacity-50";

export const buttonStyles = {
  primary: `${btn} bg-inverse text-on-inverse`,
  outline: `${btn} border-line bg-card text-ink border`,
  danger: `${btn} bg-danger text-on-danger`,
  dangerSoft: `${btn} bg-danger-tint text-danger-text`,
  ghost: `${btn} text-ink bg-transparent`,
} as const;

// HeroUI fields have a 0px border, and add their own outline + ring when focused or invalid.
// Its invalid style also sets a 3px ring offset, so even `ring-0` drew a 3px dark ring —
// `ring-offset-0` removes it. The state shows on the border only, as in the design:
// purple while focused, red when invalid.
// No `read-only:` here: that selector also matches buttons (the Select trigger) and turns them grey.
export const fieldStyles =
  "rounded-small border-line bg-card text-p3 text-ink placeholder:text-ink-muted h-12 w-full border px-4 shadow-none outline-none ring-0 ring-offset-0 focus:border-accent data-[focused]:border-accent data-[invalid]:border-danger-text";

/** Extra classes for a field the owner cannot edit. */
export const readOnlyFieldStyles = "bg-subtle text-ink-secondary";

export const labelStyles = "text-p4 text-ink mb-2 block font-bold";

export const codeBlockStyles =
  "rounded-small bg-inverse text-on-inverse text-c1 overflow-x-auto p-5 font-mono leading-6 whitespace-pre";
