import { notFound } from "next/navigation";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { KnowledgeBaseScreen } from "@/features/knowledge-base/components/knowledge-base-screen";
import { toKnowledgeSource } from "@/features/knowledge-base/types";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getMyQuota } from "@/services/analytics.service";
import { getChatbot } from "@/services/chatbot.service";
import { getDocuments } from "@/services/document.service";

export default async function Page({
  params,
}: {
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;

  let chatbot, documents, quota;
  try {
    [chatbot, documents, quota] = await Promise.all([
      getChatbot(chatbotId),
      getDocuments(chatbotId),
      // Null when it fails, so the documents still show.
      getMyQuota(),
    ]);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) notFound();
      const t = await getTranslations("chatbots.loadError");
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("detailTitle")}
          retryHref={`/chatbots/${chatbotId}/knowledge-base`}
        />
      );
    }
    throw error;
  }

  return (
    <KnowledgeBaseScreen
      chatbotId={chatbotId}
      status={chatbot.status}
      documents={documents.items.map(toKnowledgeSource)}
      storage={
        quota && {
          usedBytes: quota.storageUsedBytes,
          quotaBytes: quota.maxStorageBytes,
        }
      }
    />
  );
}
