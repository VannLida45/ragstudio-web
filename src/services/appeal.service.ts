// Every API call for the owner's appeal dialog. Server side only.
// The admin side is in admin-appeal.service.ts.
import type { ApiAppeal } from "@/types/appeal";
import { api } from "@/lib/api";

/** Every appeal of one chatbot, newest first. */
export function getChatbotAppeals(chatbotId: string) {
  return api.get<ApiAppeal[]>(`/api/chatbots/${chatbotId}/appeals`);
}

/**
 * Sends a new appeal. Only for a DISABLED chatbot without a PENDING appeal:
 * otherwise 409 APPEAL_NOT_ALLOWED or APPEAL_PENDING.
 */
export function submitAppeal(chatbotId: string, message: string) {
  return api.post<ApiAppeal>(`/api/chatbots/${chatbotId}/appeals`, { message });
}
