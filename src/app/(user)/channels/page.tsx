import { PageHeader } from "@/components/layout/page-header";
import { CHANNEL_ORDER } from "@/constants/channels";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import {
  isoDate,
  isoDaysBefore,
  OVERVIEW_RANGE_DAYS,
} from "@/features/chatbots/overview";
import { ChannelsScreen } from "@/features/channels/components/channels-screen";
import { toChatbotChannels } from "@/features/channels/map";
import {
  getChannelBranding,
  saveChannelBranding,
} from "@/features/channels/store";
import type { ChannelBranding } from "@/features/channels/types";
import type { ChatbotChannel } from "@/types/chatbot";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbotChannelStats } from "@/services/analytics.service";
import { getChatbot, getChatbots, getChatbotChannels } from "@/services/chatbot.service";

const WEEK = OVERVIEW_RANGE_DAYS["7d"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ chatbot?: string; channel?: string }>;
}) {
  const { chatbot, channel } = await searchParams;
  const t = await getTranslations("channels");

  let chatbots;
  try {
    chatbots = (await getChatbots()).items;
  } catch (error) {
    if (error instanceof ApiError) {
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("loadError.list")}
          retryHref="/channels"
        />
      );
    }
    throw error;
  }

  const bot = chatbots.find((item) => item.id === chatbot) ?? null;

  // The cards show messages per channel this week against last week, which
  // the channel endpoints do not count: those numbers come from analytics.
  const today = new Date();
  let channels = null;
  // NO-API: the page title and color of the public link have no field on the
  // channel endpoints, so they come from the mock store.
  let branding: ChannelBranding | null = null;
  let widgetBranding: ChannelBranding | null = null;
  if (bot) {
    try {
      const [api, week, weekBefore, detail] = await Promise.all([
        getChatbotChannels(bot.id),
        getChatbotChannelStats(bot.id, isoDaysBefore(today, WEEK - 1), isoDate(today)),
        getChatbotChannelStats(
          bot.id,
          isoDaysBefore(today, WEEK * 2 - 1),
          isoDaysBefore(today, WEEK),
        ),
        getChatbot(bot.id),
      ]);
      channels = toChatbotChannels(api, week, weekBefore);

      // NO-API: the guest session carries no source visibility, so the link
      // page reads the owner's setting from the store. Saving the
      // Configuration tab writes it; this keeps a chatbot whose setting was
      // saved before that in step as well.
      const saved = detail.config.sourceVisibility;
      const token = channels.link.slug;
      branding = await getChannelBranding(token ?? "");
      if (token && branding?.sourceVisibility !== saved) {
        await saveChannelBranding(token, { sourceVisibility: saved });
        branding = { ...branding, sourceVisibility: saved };
      }

      // NO-API: the guest session carries no Telegram bot either, so the
      // link page reads it from the store too. Only a connected bot is kept:
      // disconnecting one, or a token Telegram refused, clears it and takes
      // the button off the public chat. The widget is left out on purpose —
      // there a reader is already on someone else's website.
      const connectedBot =
        channels.telegram.status === "CONNECTED"
          ? (channels.telegram.botUsername ?? undefined)
          : undefined;
      if (token && branding?.telegramBotUsername !== connectedBot) {
        await saveChannelBranding(token, { telegramBotUsername: connectedBot });
        branding = { ...branding, telegramBotUsername: connectedBot };
      }

      // The widget keeps its own title and color, under its own token, and
      // shares the chatbot's source visibility.
      const widgetToken = channels.widget.widgetKey;
      widgetBranding = await getChannelBranding(widgetToken ?? "");
      if (widgetToken && widgetBranding?.sourceVisibility !== saved) {
        await saveChannelBranding(widgetToken, { sourceVisibility: saved });
        widgetBranding = { ...widgetBranding, sourceVisibility: saved };
      }
    } catch (error) {
      if (error instanceof ApiError) {
        return (
          <ChatbotLoadError
            errorCode={error.errorCode}
            status={error.status}
            title={t("loadError.detail")}
            retryHref={`/channels?chatbot=${bot.id}`}
          />
        );
      }
      throw error;
    }
  }

  const picked = CHANNEL_ORDER.find((item) => item.toLowerCase() === channel) ?? null;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="mt-8">
        <ChannelsScreen
          chatbots={chatbots.map(({ id, name }) => ({ id, name }))}
          selected={
            bot && channels
              ? {
                  id: bot.id,
                  name: bot.name,
                  status: bot.status,
                  channels,
                  branding,
                  widgetBranding,
                }
              : null
          }
          channel={bot ? (picked as ChatbotChannel | null) : null}
          now={Date.now()}
        />
      </div>
    </>
  );
}
