import { notFound } from "next/navigation";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { ConfigurationForm } from "@/features/configuration/components/configuration-form";
import { toConfigValues } from "@/features/configuration/map";
import type { Model } from "@/features/models/types";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbot } from "@/services/chatbot.service";
import { getModels } from "@/services/model.service";

/** The pickers only need the id, the name and which one is the default. */
function toOptions(models: Model[], isDefault: (model: Model) => boolean) {
  return models.map((model) => ({
    id: model.id,
    label: model.name,
    isDefault: isDefault(model),
  }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;

  let chatbot, models;
  try {
    [chatbot, models] = await Promise.all([getChatbot(chatbotId), getModels()]);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) notFound();
      const t = await getTranslations("configuration");
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("loadErrorTitle")}
          retryHref={`/chatbots/${chatbotId}/configuration`}
        />
      );
    }
    throw error;
  }

  return (
    <ConfigurationForm
      chatbot={chatbot}
      saved={toConfigValues(chatbot.config, chatbot.starterQuestions)}
      chatModels={toOptions(models.chat, (model) => model.defaultChat)}
      embeddingModels={toOptions(
        models.embedding,
        (model) => model.defaultEmbedding,
      )}
    />
  );
}
