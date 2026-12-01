// Admin reads from the chat service. Server side only.
import type {
  LiveSessions,
  ReportedChatbotCount,
} from "@/features/platform-overview/types";
import { api } from "@/lib/api";

/** Guest sessions not yet expired, across every chatbot. */
export function getLiveSessions() {
  return api.get<LiveSessions>("/api/admin/chat/sessions/live");
}

/** How many chatbots have at least one OPEN report. */
export async function getReportedChatbotCount() {
  const page = await api.get<ReportedChatbotCount>(
    "/api/admin/moderation/chatbots",
    { params: { size: 1 } },
  );
  return page.totalItems;
}
