// Every API call for the admin Moderation screens. Server side only.
// Reports come from the chat service, chatbots from the chatbot service and
// owners from the account service.
import type { ChatbotStatus } from "@/constants/chatbot";
import type {
  ApiAdminChatbot,
  ApiAdminChatbotPage,
  ApiOwner,
  ApiReportedChatbotPage,
  ApiReportPage,
} from "@/features/moderation/types";
import { api } from "@/lib/api";

/** API names of the two sorts in the Sort menu. */
const SORTS = {
  most: "openReports,desc",
  fewest: "openReports,asc",
} as const;

// Reads ---------------------------------------------------------------------

/**
 * One page of chatbots with at least one OPEN report. `chatbotStatus` filters by
 * the chatbot's status; leave it out for all. (`status` on this endpoint is the
 * report status, so it is not used here and stays OPEN.)
 */
export function getReportedChatbots(
  sort: keyof typeof SORTS,
  page: number,
  size: number,
  chatbotStatus?: ChatbotStatus,
) {
  return api.get<ApiReportedChatbotPage>("/api/admin/moderation/chatbots", {
    params: { sort: SORTS[sort], chatbotStatus, page, size },
  });
}

/** OPEN reports, newest first: all chatbots, or one. */
export function getOpenReports(chatbotId?: string, size = 100) {
  return api.get<ApiReportPage>("/api/admin/moderation/reports", {
    params: { chatbotId, status: "OPEN", size },
  });
}

/** Up to 100 chatbots by id, with their status, channels and owner. */
export function getChatbotsByIds(ids: string[]) {
  return api.get<ApiAdminChatbotPage>("/api/admin/chatbots", {
    params: { ids: ids.join(","), size: ids.length },
  });
}

/** How many chatbots are DISABLED on the whole platform. */
export async function countDisabledChatbots() {
  const page = await api.get<ApiAdminChatbotPage>("/api/admin/chatbots", {
    params: { status: "DISABLED", size: 1 },
  });
  return page.totalItems;
}

export function getAdminChatbot(id: string) {
  return api.get<ApiAdminChatbot>(`/api/admin/chatbots/${id}`);
}

/** Up to 100 users by id. */
export async function getOwnersByIds(ids: string[]) {
  const page = await api.get<{ items: ApiOwner[] }>("/api/admin/users", {
    params: { ids: ids.join(","), size: ids.length },
  });
  return page.items;
}

export function getOwner(userId: string) {
  return api.get<ApiOwner>(`/api/admin/users/${userId}`);
}

// Actions. Every one needs a reason, saved in the audit log. --------------------

/** ACTIVE or PAUSED → DISABLED. */
export function disableChatbot(id: string, reason: string) {
  return api.post<ApiAdminChatbot>(`/api/admin/chatbots/${id}/disable`, { reason });
}

/** DISABLED → PAUSED. */
export function reenableChatbot(id: string, reason: string) {
  return api.post<ApiAdminChatbot>(`/api/admin/chatbots/${id}/reenable`, { reason });
}

export function suspendOwner(userId: string, reason: string) {
  return api.post<ApiOwner>(`/api/admin/users/${userId}/suspend`, { reason });
}

export function reactivateOwner(userId: string, reason: string) {
  return api.post<ApiOwner>(`/api/admin/users/${userId}/reactivate`, { reason });
}
