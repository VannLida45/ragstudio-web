import { intlLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { ChatbotOverview } from "@/features/chatbots/components/chatbot-overview";
import { connectedChannelsOf } from "@/features/chatbots/channels";
import {
  buildChatbotOverview,
  isoDate,
  isoDaysBefore,
  OVERVIEW_RANGE_DAYS,
  OVERVIEW_TREND_DAYS,
} from "@/features/chatbots/overview";
import { toKnowledgeSource } from "@/features/knowledge-base/types";
import { getLocale, getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import {
  getChatbotAnalyticsOverview,
  getChatbotChannelStats,
  getChatbotTrends,
} from "@/services/analytics.service";
import { getChatbot, getChatbotChannels } from "@/services/chatbot.service";
import { getDocuments } from "@/services/document.service";
import { getModels } from "@/services/model.service";

export default async function Page({
  params,
}: {
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;
  const [t, locale] = await Promise.all([
    getTranslations("chatbots"),
    getLocale(),
  ]);

  // 60 days of daily points cover all three ranges of the Messages card and
  // the range before each one, so the card switches without another call.
  const today = new Date();
  const to = isoDate(today);

  let chatbot, channels, models, documents, trends, channelStats, month;
  try {
    [chatbot, channels, models, documents, trends, channelStats, month] =
      await Promise.all([
        getChatbot(chatbotId),
        getChatbotChannels(chatbotId),
        getModels(),
        getDocuments(chatbotId),
        getChatbotTrends(
          chatbotId,
          isoDaysBefore(today, OVERVIEW_TREND_DAYS - 1),
          to,
        ),
        getChatbotChannelStats(
          chatbotId,
          isoDaysBefore(today, OVERVIEW_RANGE_DAYS["7d"] - 1),
          to,
        ),
        getChatbotAnalyticsOverview(chatbotId, "MONTH"),
      ]);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) notFound();
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("loadError.detailTitle")}
          retryHref={`/chatbots/${chatbotId}`}
        />
      );
    }
    throw error;
  }

  const chatModelName =
    models.chat.find((model) => model.id === chatbot.config.chatModelId)?.name ??
    t("modelNotAvailable");

  const embeddingModelName =
    models.embedding.find(
      (model) => model.id === chatbot.config.embeddingModelId,
    )?.name ?? t("modelNotAvailable");

  return (
    <ChatbotOverview
      chatbot={chatbot}
      connected={connectedChannelsOf(channels)}
      overview={buildChatbotOverview(
        trends.points,
        channelStats,
        month.totals,
        intlLocale(locale),
      )}
      documents={documents.items.map(toKnowledgeSource)}
      chatModelName={chatModelName}
      embeddingModelName={embeddingModelName}
    />
  );
}
