import { MODELS_COPY } from "@/constants/models";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { ModelsView } from "@/features/models/components/models-view";
import { toAdminModel, toPlatformDefaults } from "@/features/models/map";
import { ApiError } from "@/lib/api";
import { getAdminModels } from "@/services/model.service";

export default async function Page() {
  try {
    const list = await getAdminModels();
    return (
      <ModelsView
        models={list.map(toAdminModel)}
        defaults={toPlatformDefaults(list)}
      />
    );
  } catch (error) {
    if (error instanceof ApiError) {
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={MODELS_COPY.loadTitle}
          retryHref="/admin/models"
        />
      );
    }
    throw error;
  }
}
