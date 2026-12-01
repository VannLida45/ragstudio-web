// Types for the three channels of one chatbot, as the API returns them
// (ChannelsResponse) plus the per-channel counts from the analytics service.

import type { SourceVisibility } from "@/constants/guest-chat";

/** NONE: no link yet. NOT_ENABLED: link made but never switched on. */
export type LinkStatus = "NONE" | "NOT_ENABLED" | "LIVE" | "DISABLED";

/** NONE: no embed code yet. NOT_ENABLED: code made but never switched on. */
export type WidgetStatus = "NONE" | "NOT_ENABLED" | "ENABLED" | "DISABLED";

export type TelegramStatus = "DISCONNECTED" | "ERROR" | "CONNECTED";

/** Messages a channel answered in the last week, and the change on the week before. */
export type ChannelCounts = {
  messagesThisWeek: number;
  /** Change against the week before, in percent. */
  deltaPercent: number;
};

/**
 * What a guest sees on the public link page: its title and color.
 *
 * NO-API: the channel endpoints have no field for either, so these are saved
 * in the mock store (features/channels/store.ts) for now.
 */
export type ChannelBranding = {
  pageTitle?: string;
  /** "#rrggbb". */
  themeColor?: string;
  /**
   * The chatbot's "Source visibility" from the Configuration tab. The guest
   * page needs it to know whether a source may be opened, and the guest
   * endpoints do not send it.
   */
  sourceVisibility?: SourceVisibility;
  /**
   * The @username of the connected Telegram bot, for the Telegram button on
   * the public link page. Set only while a bot is really connected, so
   * disconnecting one takes the button off the chat.
   *
   * NO-API: waiting for GuestSessionResponse.telegramBotUsername. The owner's
   * side has it (TelegramSettings.botUsername), but no guest endpoint sends
   * it, so the channels page copies it here.
   */
  telegramBotUsername?: string;
};

export type PublicLinkSettings = ChannelCounts & {
  status: LinkStatus;
  /** ISO date, or null when the link never expires. */
  expiresAt: string | null;
  /** Key at the end of the guest URL. null until the link is made. */
  slug: string | null;
  /** The whole guest URL, built by the API. null until the link is made. */
  url: string | null;
  /** ISO date the link was generated. null until it is made. */
  createdAt: string | null;
  /** TODO: the API has no last-activity date yet. Always null. */
  lastActivityAt: string | null;
};

export type WebWidgetSettings = ChannelCounts & {
  status: WidgetStatus;
  domains: string[];
  /** Goes into the embed code. null until the code is made. */
  widgetKey: string | null;
  /** The embed code itself, built by the API. */
  snippet: string | null;
  /** TODO: the API has no last-activity date yet. Always null. */
  lastActivityAt: string | null;
};

export type TelegramSettings = ChannelCounts & {
  status: TelegramStatus;
  /** "@ragstudio_support_bot". null until a bot is connected once. */
  botUsername: string | null;
  /** Why Telegram refused the token. Only set when status is ERROR. */
  error: string | null;
  /** ISO date the bot was connected. */
  connectedAt: string | null;
  /** NO-API: waiting for TelegramResponse.tokenHint. Always null. */
  tokenHint: string | null;
  /** NO-API: waiting for TelegramResponse.stoppedAt. Always null. */
  stoppedAt: string | null;
  /** NO-API: waiting for TelegramResponse.lastActivityAt. Always null. */
  lastActivityAt: string | null;
};

export type ChatbotChannels = {
  link: PublicLinkSettings;
  widget: WebWidgetSettings;
  telegram: TelegramSettings;
  /** All messages this week against last week, in percent. */
  deltaPercent: number;
};
