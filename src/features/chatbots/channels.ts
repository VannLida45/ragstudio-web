// Which channels of a chatbot are answering guests right now.
// Pure function, so the header and the Overview tab agree.

import type { ChatbotChannel } from "@/types/chatbot";
import type { ChatbotChannels } from "./types";

/**
 * The channels that are switched on.
 *
 * A channel the owner never set up is missing from the response. A public link
 * or a widget counts only while it is enabled, and Telegram only while it is
 * connected: a Telegram bot in ERROR answers nobody.
 */
export function connectedChannelsOf(
  channels: ChatbotChannels | null,
): ChatbotChannel[] {
  if (!channels) return [];

  const connected: ChatbotChannel[] = [];
  if (channels.publicLink?.enabled) connected.push("LINK");
  if (channels.widget?.enabled) connected.push("WIDGET");
  if (channels.telegram?.status === "CONNECTED") connected.push("TELEGRAM");
  return connected;
}
