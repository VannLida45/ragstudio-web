import { ChatbotList } from "@/features/chatbots/components/chatbot-list";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getChatbots } from "@/services/chatbot.service";

export default async function Page() {
  try {
    const { items } = await getChatbots();
    return <ChatbotList chatbots={items} />;
  } catch (error) {
    if (error instanceof ApiError) {
      const t = await getTranslations("chatbots.loadError");
      return (
        <ChatbotLoadError
          errorCode={error.errorCode}
          status={error.status}
          title={t("listTitle")}
          retryHref="/chatbots"
        />
      );
    }
    throw error;
  }
}
