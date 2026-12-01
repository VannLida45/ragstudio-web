import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { PlaygroundView } from "@/features/playground/components/playground-view";
import type { PlaygroundChatbot } from "@/types/playground";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbot, getChatbots } from "@/services/chatbot.service";
import { getModels } from "@/services/model.service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("playground");
  return { title: t("title") };
}

/** Chatbots shown first when nothing is picked yet: the latest changed ones. */
const RECENT_CHATBOT_COUNT = 3;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ chatbot?: string }>;
}) {
  const { chatbot: wanted } = await searchParams;
  const t = await getTranslations("playground");

  let chatbots;
  try {
    chatbots = (await getChatbots()).items;
  } catch (error) {
    if (error instanceof ApiError) {
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("loadErrorTitle")}
          retryHref="/playground"
        />
      );
    }
    throw error;
  }

  // Only the chatbot being opened is loaded in full. Picking another one
  // fetches that one, through app/api/chatbots/[chatbotId].
  let initialChatbot: PlaygroundChatbot | null = null;
  if (wanted && chatbots.some((bot) => bot.id === wanted)) {
    try {
      const [detail, models] = await Promise.all([
        getChatbot(wanted),
        getModels(),
      ]);
      initialChatbot = {
        id: detail.id,
        name: detail.name,
        status: detail.status,
        model:
          models.chat.find((model) => model.id === detail.config.chatModelId)
            ?.name ?? t("modelNotAvailable"),
        starterQuestions: detail.starterQuestions,
        sourceVisibility: detail.config.sourceVisibility,
        maxContextTokens: detail.config.maxContextTokens,
      };
    } catch (error) {
      // The list still works, so the owner can pick another chatbot.
      if (!(error instanceof ApiError)) throw error;
    }
  }

  const recentIds = [...chatbots]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, RECENT_CHATBOT_COUNT)
    .map((bot) => bot.id);

  return (
    <div className="flex h-[calc(100svh-6.75rem)] min-h-0 flex-col md:h-[calc(100svh-4rem)]">
      {/* The window's height (the layout's padding taken off): the header and
          breadcrumb stay, only the chat scrolls, inside its box. No
          overflow-hidden here: the header reaches into the layout's padding
          (-mx-8 -mt-8) to span the full width, and it would be cut off. */}
      <PageHeader title={t("title")} description={t("description")} />
      <PlaygroundView
        chatbots={chatbots.map((bot) => ({
          id: bot.id,
          name: bot.name,
          status: bot.status,
        }))}
        recentIds={recentIds}
        initialChatbot={initialChatbot}
      />
    </div>
  );
}
