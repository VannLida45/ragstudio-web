// Text helpers shared by the channel cards and the overview.
import type { Translator } from "@/i18n/translator";
import type { ChatbotStatus } from "@/types/chatbot";

/** Why guests cannot chat on a switched-on channel while the chatbot is not ACTIVE. */
export function chatbotOfflineNote(
  t: Translator<"channels">,
  status: ChatbotStatus,
) {
  switch (status) {
    case "PAUSED":
    case "DRAFT":
    case "PENDING":
    case "DISABLED":
      return t(`offline.${status}`);
    default:
      return t("offline.other");
  }
}
