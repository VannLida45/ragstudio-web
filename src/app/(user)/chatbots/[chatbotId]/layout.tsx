import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { QueryProvider } from "@/components/layout/query-provider";
import { ChatbotDetailHeader } from "@/features/chatbots/components/chatbot-detail-header";
import { ChatbotTabs } from "@/features/chatbots/components/chatbot-tabs";
import { ChatbotBreadcrumb } from "@/features/chatbots/components/chatbot-breadcrumb";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { toAppeal } from "@/features/appeals/map";
import { connectedChannelsOf } from "@/features/chatbots/channels";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbotAppeals } from "@/services/appeal.service";
import { getChatbot, getChatbotChannels } from "@/services/chatbot.service";
import { getModels } from "@/services/model.service";

// Shared by every chatbot tab: breadcrumb, bot header and the tab bar.
export default async function ChatbotLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;
  const t = await getTranslations("chatbots");

  // The header needs the chatbot itself, the channels guests can reach it on
  // and the name of its chat model. One failing call fails the whole screen.
  let chatbot, channels, models;
  try {
    [chatbot, channels, models] = await Promise.all([
      getChatbot(chatbotId),
      getChatbotChannels(chatbotId),
      getModels(),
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

  const connected = connectedChannelsOf(channels);
  const chatModelName =
    models.chat.find((model) => model.id === chatbot.config.chatModelId)?.name ??
    t("modelNotAvailable");

  // A chatbot an admin disabled can be appealed, so the header needs the
  // admin's reason and the latest appeal to fill the appeal dialog. An
  // approved appeal leaves the chatbot PAUSED, so paused ones are checked too.
  const disabledBy = chatbot.disabledReason
    ? {
        reason: chatbot.disabledReason,
        at: chatbot.disabledAt ?? null,
        byName: chatbot.disabledByName ?? null,
      }
    : null;
  let appeal = null;
  let appealLoadFailed = false;
  if (disabledBy || chatbot.status === "DISABLED" || chatbot.status === "PAUSED") {
    try {
      // Newest first, so the first one is the latest.
      const [latest] = await getChatbotAppeals(chatbot.id);
      appeal = latest ? toAppeal(latest) : null;
      // An approved appeal leaves the chatbot PAUSED. If the chatbot is
      // DISABLED again, that appeal is from an earlier disable and is done:
      // the owner starts over at the reason screen and can appeal again.
      if (chatbot.status === "DISABLED" && appeal?.status === "APPROVED") {
        appeal = null;
      }
    } catch (error) {
      // The rest of the page still works; the dialog says it could not load.
      if (!(error instanceof ApiError)) throw error;
      appealLoadFailed = true;
    }
  }

  return (
    // The Knowledge base tab watches its documents while they are indexing,
    // so these pages get a TanStack Query client. The root layout does not.
    <QueryProvider>
      {/* Flex column so a tab that fills the height (the loading ring) can. */}
      <div className="flex flex-1 flex-col">
        <PageHeader
          title={t("page.title")}
          description={t("page.description")}
        />

        <div className="mt-6 flex flex-1 flex-col space-y-6">
          <ChatbotBreadcrumb name={chatbot.name} />

          <ChatbotDetailHeader
            chatbot={chatbot}
            connected={connected}
            chatModelName={chatModelName}
            disabledBy={disabledBy}
            appeal={appeal}
            appealLoadFailed={appealLoadFailed}
          />

          <ChatbotTabs chatbotId={chatbot.id} />

          {children}
        </div>
      </div>
    </QueryProvider>
  );
}
