// Channels screen: defaults and limits.
// The text of the screen is in src/messages/<locale>/channels.json.
// Channels are public link, web widget and Telegram only (see CLAUDE.md).

import type { ChatbotChannel } from "@/types/chatbot";

/** Theme / primary color a new link or widget starts with. */
export const DEFAULT_CHANNEL_COLOR = "#111111";

/** Domain used in the live preview before the owner adds one. */
export const PREVIEW_DOMAIN = "shop.example.com";

/**
 * Name and one-line description of each channel, in English.
 * The Channels screen reads `names` and `summary` from the messages instead
 * and only uses `initials` from here. The chatbot Overview still reads the rest.
 */
export const CHANNEL_INFO: Record<
  ChatbotChannel,
  { name: string; initials: string; summary: string }
> = {
  LINK: {
    name: "Public Share Link",
    initials: "PL",
    summary: "Guests chat on a hosted page via a shareable link",
  },
  WIDGET: {
    name: "Web Widget",
    initials: "WW",
    summary: "Chat bubble embedded on",
  },
  TELEGRAM: {
    name: "Telegram",
    initials: "TG",
    summary: "Connect a Telegram bot with its bot token",
  },
};

export const CHANNEL_ORDER: ChatbotChannel[] = ["LINK", "WIDGET", "TELEGRAM"];

/** How long the message after an action stays, in ms. */
export const FEEDBACK_TIMEOUT = 4000;

/** Page title limits. Guests see this at the top of the public chat page. */
export const PAGE_TITLE_MAX = 50;
/**
 * A page title is letters, numbers and spaces. \p{L} and \p{M} cover every
 * language, including Khmer and Korean (\p{M} keeps Khmer vowel signs).
 */
export const PAGE_TITLE_PATTERN = /^[\p{L}\p{M}\p{N} ]*$/u;
/** Any character a page title may not contain. */
export const PAGE_TITLE_INVALID_CHARS = /[^\p{L}\p{M}\p{N} ]/gu;

/** "#rrggbb", the only shape the color setting produces. */
export const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/;

/** Shape of a Telegram bot token: "<digits>:<35 letters, digits, - or _>". */
export const TELEGRAM_TOKEN_PATTERN = /^\d{6,}:[\w-]{30,}$/;
