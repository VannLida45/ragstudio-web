import { NEW_CHATBOT_DEFAULTS } from "@/constants/chatbot";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { CreateChatbotWizard } from "@/features/chatbots/components/create-chatbot-wizard";
import type { Model } from "@/features/models/types";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbots } from "@/services/chatbot.service";
import { getModels } from "@/services/model.service";

/** The pickers in step 2 only need the id, the name and which one is default. */
function toOptions(models: Model[], isDefault: (model: Model) => boolean) {
  return models.map((model) => ({
    id: model.id,
    label: model.name,
    isDefault: isDefault(model),
  }));
}

export default async function Page() {
  let models, chatbots;
  try {
    [models, chatbots] = await Promise.all([getModels(), getChatbots()]);
  } catch (error) {
    if (error instanceof ApiError) {
      const t = await getTranslations("chatbots.loadError");
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("createTitle")}
          retryHref="/chatbots/new"
        />
      );
    }
    throw error;
  }

  const chatModels = toOptions(models.chat, (model) => model.defaultChat);
  const embeddingModels = toOptions(
    models.embedding,
    (model) => model.defaultEmbedding,
  );

  return (
    <CreateChatbotWizard
      chatModels={chatModels}
      embeddingModels={embeddingModels}
      defaults={{
        // Product defaults from constants/, plus the admin's default models.
        ...NEW_CHATBOT_DEFAULTS,
        chatModelId:
          chatModels.find((model) => model.isDefault)?.id ??
          chatModels[0]?.id ??
          "",
        embeddingModelId:
          embeddingModels.find((model) => model.isDefault)?.id ??
          embeddingModels[0]?.id ??
          "",
      }}
      existingNames={chatbots.items.map((bot) => bot.name)}
    />
  );
}
