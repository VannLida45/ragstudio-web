// Between the API's channels and the three cards on screen.
// Pure functions: the counts come from analytics, the rest from the chatbot
// service, and this joins them.

import type { ChannelBreakdown } from "@/features/analytics/types";
import type { ChatbotChannels as ApiChannels } from "@/features/chatbots/types";
import type {
  ChannelCounts,
  ChatbotChannels,
  PublicLinkSettings,
  TelegramSettings,
  WebWidgetSettings,
} from "./types";

type ApiPublicLink = NonNullable<ApiChannels["publicLink"]>;
type ApiWidget = NonNullable<ApiChannels["widget"]>;
type ApiTelegram = NonNullable<ApiChannels["telegram"]>;

/**
 * The counts a card already has, to carry across a save.
 *
 * A card holds a whole settings object, which *is* a `ChannelCounts` as well,
 * so passing it straight back compiles — and then overwrites the API's new
 * answer with the old one. Regenerating a link looked like it did nothing,
 * because the card kept showing the token it had before. This takes the two
 * fields that really are counts, and nothing else.
 */
export function countsOf(settings: ChannelCounts): ChannelCounts {
  return {
    messagesThisWeek: settings.messagesThisWeek,
    deltaPercent: settings.deltaPercent,
  };
}

/** The analytics name for each card. The UI calls the public link "LINK". */
const ANALYTICS_CHANNEL = {
  LINK: "PUBLIC_LINK",
  WIDGET: "WIDGET",
  TELEGRAM: "TELEGRAM",
} as const;

function messagesOf(breakdown: ChannelBreakdown | null, channel: string) {
  return (
    breakdown?.channels.find((stats) => stats.channel === channel)?.totals
      .messages ?? 0
  );
}

/**
 * Change against the week before, in whole percent. Nothing before means
 * there is nothing to compare with, so the change is 0.
 */
function deltaPercent(now: number, before: number) {
  if (before === 0) return 0;
  return Math.round(((now - before) / before) * 100);
}

function counts(
  week: ChannelBreakdown | null,
  weekBefore: ChannelBreakdown | null,
  channel: string,
): ChannelCounts {
  const messagesThisWeek = messagesOf(week, channel);
  return {
    messagesThisWeek,
    deltaPercent: deltaPercent(messagesThisWeek, messagesOf(weekBefore, channel)),
  };
}

/**
 * One channel as its card reads it. The counts are passed in, because they
 * come from analytics and a save does not change them.
 *
 * The API says only whether a channel is switched on, so a channel that was
 * never switched on and one that was switched off both read as DISABLED.
 */
export function toPublicLink(
  link: ApiPublicLink | null,
  counts: ChannelCounts,
): PublicLinkSettings {
  return {
    // The counts come first: everything below is the API's own answer,
    // and must never be written over by what the card had before.
    ...counts,
    status: !link ? "NONE" : link.enabled ? "LIVE" : "DISABLED",
    expiresAt: link?.expiresAt ?? null,
    slug: link?.token ?? null,
    url: link?.url ?? null,
    createdAt: link?.createdAt ?? null,
    lastActivityAt: null,
  };
}

export function toWidget(
  widget: ApiWidget | null,
  counts: ChannelCounts,
): WebWidgetSettings {
  return {
    // The counts come first: everything below is the API's own answer,
    // and must never be written over by what the card had before.
    ...counts,
    status: !widget ? "NONE" : widget.enabled ? "ENABLED" : "DISABLED",
    domains: widget?.allowedDomains ?? [],
    widgetKey: widget?.token ?? null,
    snippet: widget?.snippet ?? null,
    lastActivityAt: null,
  };
}

export function toTelegram(
  telegram: ApiTelegram | null,
  counts: ChannelCounts,
): TelegramSettings {
  return {
    // The counts come first: everything below is the API's own answer,
    // and must never be written over by what the card had before.
    ...counts,
    status: !telegram
      ? "DISCONNECTED"
      : telegram.status === "ERROR"
        ? "ERROR"
        : "CONNECTED",
    botUsername: telegram?.botUsername ?? null,
    error: telegram?.errorReason ?? null,
    connectedAt: telegram?.connectedAt ?? null,
    // TelegramResponse is channelId, status, botUsername, errorReason and
    // connectedAt (Swagger, 15 Nov 2026). The three below have no field yet.
    // NO-API: waiting for TelegramResponse.tokenHint
    tokenHint: null,
    // NO-API: waiting for TelegramResponse.stoppedAt
    stoppedAt: null,
    // NO-API: waiting for TelegramResponse.lastActivityAt
    lastActivityAt: null,
  };
}

/** Everything the three channel cards show. */
export function toChatbotChannels(
  channels: ApiChannels,
  week: ChannelBreakdown | null,
  weekBefore: ChannelBreakdown | null,
): ChatbotChannels {
  const everyChannel = ["PUBLIC_LINK", "WIDGET", "TELEGRAM"] as const;
  const allNow = everyChannel.reduce((t, c) => t + messagesOf(week, c), 0);
  const allBefore = everyChannel.reduce(
    (t, c) => t + messagesOf(weekBefore, c),
    0,
  );

  return {
    link: toPublicLink(
      channels.publicLink ?? null,
      counts(week, weekBefore, ANALYTICS_CHANNEL.LINK),
    ),
    widget: toWidget(
      channels.widget ?? null,
      counts(week, weekBefore, ANALYTICS_CHANNEL.WIDGET),
    ),
    telegram: toTelegram(
      channels.telegram ?? null,
      counts(week, weekBefore, ANALYTICS_CHANNEL.TELEGRAM),
    ),
    deltaPercent: deltaPercent(allNow, allBefore),
  };
}
