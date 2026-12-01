import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Our design tokens use `text-*` for two different things: the type scale
 * (text-s1, text-p3 …) and the ink colours (text-ink, text-on-inverse …).
 * tailwind-merge cannot tell them apart on its own and would drop one of them,
 * so both lists are declared here. Add new tokens to the matching list.
 */
const FONT_SIZES = [
  "display",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "s1",
  "s2",
  "p1",
  "p2",
  "p3",
  "p4",
  "c1",
  "c2",
  "c3",
  "eyebrow",
  "btn-sm",
  "btn-md",
  "label",
];

const TEXT_COLORS = [
  "ink",
  "ink-body",
  "ink-secondary",
  "ink-muted",
  "ink-disabled",
  "on-inverse",
  "on-danger",
  "on-toast",
  "accent",
  "success",
  "success-text",
  "warning",
  "warning-text",
  "danger",
  "danger-text",
  "info-text",
  "neutral-text",
  "notice-danger-icon",
];

const RADII = [
  "xs",
  "tag",
  "small",
  "input",
  "card",
  "card-sm",
  "pill",
];

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: FONT_SIZES }],
      "text-color": [{ text: TEXT_COLORS }],
      rounded: [{ rounded: RADII }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
