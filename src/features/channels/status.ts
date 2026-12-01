// What guests really get from a channel: the channel's own status is not enough,
// the chatbot must be ACTIVE and a public link must not be expired.
// Only type imports, so the unit tests can load this file.

import type { ChatbotChannel, ChatbotStatus } from "@/types/chatbot";
import type { ChatbotChannels, LinkStatus, TelegramStatus, WidgetStatus } from "./types";

/**
 * LIVE: guests can chat. OFF: the owner has not switched it on.
 * EXPIRED: the link's expiry date has passed. BOT_OFFLINE: switched on, but the
 * chatbot is not ACTIVE. ERROR: Telegram refused the bot token.
 */
export type ChannelState = "LIVE" | "OFF" | "EXPIRED" | "BOT_OFFLINE" | "ERROR";

/**
 * Channels the owner has set up and switched on. They are "connected" even while
 * the chatbot itself is not ACTIVE, which is what the publish checklist asks for.
 */
export function connectedChannels(channels: ChatbotChannels): ChatbotChannel[] {
  const connected: ChatbotChannel[] = [];
  if (channels.link.status === "LIVE") connected.push("LINK");
  if (channels.widget.status === "ENABLED") connected.push("WIDGET");
  if (channels.telegram.status === "CONNECTED") connected.push("TELEGRAM");
  return connected;
}

/** States the owner should fix, counted under "Needs attention". */
export const ATTENTION_STATES: ChannelState[] = ["EXPIRED", "BOT_OFFLINE", "ERROR"];

/** True when `expiresAt` is set and not after `now` (ms). Dates are compared as UTC instants. */
export function isExpired(expiresAt: string | null, now: number) {
  return expiresAt !== null && Date.parse(expiresAt) <= now;
}

/** Shared last step: a switched-on channel only works while the chatbot is ACTIVE. */
function whenOn(chatbotStatus: ChatbotStatus): ChannelState {
  return chatbotStatus === "ACTIVE" ? "LIVE" : "BOT_OFFLINE";
}

export function linkState(
  link: { status: LinkStatus; expiresAt: string | null },
  chatbotStatus: ChatbotStatus,
  now: number,
): ChannelState {
  if (link.status !== "LIVE") return "OFF";
  if (isExpired(link.expiresAt, now)) return "EXPIRED";
  return whenOn(chatbotStatus);
}

export function widgetState(
  widget: { status: WidgetStatus },
  chatbotStatus: ChatbotStatus,
): ChannelState {
  return widget.status === "ENABLED" ? whenOn(chatbotStatus) : "OFF";
}

export function telegramState(
  telegram: { status: TelegramStatus },
  chatbotStatus: ChatbotStatus,
): ChannelState {
  if (telegram.status === "ERROR") return "ERROR";
  return telegram.status === "CONNECTED" ? whenOn(chatbotStatus) : "OFF";
}
