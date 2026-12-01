import { REPORTS_LIST_SIZE } from "@/constants/analytics";
import type { ReportPage } from "@/features/analytics/types";
import { api } from "@/lib/api";

/** Reports on one of my chatbots, newest first. The API needs one chatbot per call. */
export function getChatbotReports(chatbotId: string) {
  return api.get<ReportPage>("/api/chat/reports", {
    params: { chatbotId, size: REPORTS_LIST_SIZE },
  });
}
