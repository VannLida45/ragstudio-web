// The numbers on the admin sidebar badges. Server side only.

import { getAdminCards } from "@/services/admin-analytics.service";
import { getReportedChatbotCount } from "@/services/admin-chat.service";
import { orNull } from "./monitoring";

/**
 * Moderation: chatbots with an OPEN report (the rows of the Moderation list).
 * Appeals: appeals waiting for a decision. A failed call gives 0, so its badge hides.
 */
export async function getSidebarCounts() {
  const [reportedChatbots, cards] = await Promise.all([
    orNull(getReportedChatbotCount()),
    orNull(getAdminCards()),
  ]);
  return {
    openReports: reportedChatbots ?? 0,
    pendingAppeals: cards?.pendingAppeals ?? 0,
  };
}
