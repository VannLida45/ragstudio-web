// The owner's theme color on the guest pages.

import type { CSSProperties } from "react";
import { DEFAULT_CHANNEL_COLOR } from "@/constants/channels";
import { isLightColor } from "@/features/channels/format";

/**
 * Sets the inverse tokens (avatar, question bubble, send and primary buttons) to the
 * owner's color for everything inside. The default color keeps the normal tokens,
 * so dark mode still works.
 */
export function themeStyle(color: string | undefined): CSSProperties | undefined {
  if (!color || color.toLowerCase() === DEFAULT_CHANNEL_COLOR) return undefined;
  const text = isLightColor(color) ? "#000000" : "#ffffff";
  return {
    "--bg-inverse": color,
    "--ink-inverse": text,
    "--primary": color,
    "--primary-foreground": text,
  } as CSSProperties;
}

/**
 * The owner's color inside a popup (hover card, dialog). A popup is rendered in
 * a portal on <body>, outside the wrapper themeStyle() sits on, so the color has
 * to be set on the popup itself. The accent tokens are set too, so a highlight
 * inside the popup follows the owner's color as well.
 */
export function popupThemeStyle(
  color: string | undefined,
): CSSProperties | undefined {
  const base = themeStyle(color);
  if (!base || !color) return base;
  return {
    ...base,
    // A light color is mixed with black so it still reads as text.
    "--accent": isLightColor(color)
      ? `color-mix(in srgb, ${color} 55%, #000000)`
      : color,
    "--accent-tint": `color-mix(in srgb, ${color} 14%, transparent)`,
  } as CSSProperties;
}
