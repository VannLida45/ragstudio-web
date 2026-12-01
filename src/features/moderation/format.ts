import type { PillTone } from "@/components/ui/status-pill";
import type { ChatbotStatus } from "@/constants/chatbot";

/** Pill color for each chatbot status (same colors as everywhere else). */
export const CHATBOT_STATUS_PILL_TONE: Record<ChatbotStatus, PillTone> = {
  ACTIVE: "success",
  PAUSED: "alert",
  DISABLED: "danger",
  PENDING: "warning",
  DRAFT: "neutral",
};
