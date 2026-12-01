// Every API call for the admin Appeals screens. Server side only.
// Appeals come from the chatbot service and names from the account service.
import type { AppealStatus, ApiAdminAppeal, ApiAdminAppealPage } from "@/types/appeal";
import { api } from "@/lib/api";

const APPEALS = "/api/admin/appeals";

// Reads ---------------------------------------------------------------------

/** One page of appeals, newest first, with the chatbot's status and disable reason. */
export function getAppeals(status: AppealStatus | undefined, page: number, size: number) {
  return api.get<ApiAdminAppealPage>(APPEALS, { params: { status, page, size } });
}

/**
 * How many appeals there are with one status. With `decidedFrom` and
 * `decidedTo` (UTC date-times, from inclusive, to exclusive) only the ones
 * decided in that time count.
 */
export async function countAppeals(
  status: AppealStatus,
  decidedFrom?: string,
  decidedTo?: string,
) {
  const page = await api.get<ApiAdminAppealPage>(APPEALS, {
    params: { status, decidedFrom, decidedTo, size: 1 },
  });
  return page.totalItems;
}

export function getAppeal(id: string) {
  return api.get<ApiAdminAppeal>(`${APPEALS}/${id}`);
}

/** Names and emails of up to 100 users (owners and the admins who decided). */
export async function getPeople(ids: string[]) {
  const page = await api.get<{
    items: { userId: string; email: string; fullName: string | null }[];
  }>("/api/admin/users", { params: { ids: ids.join(","), size: ids.length } });
  return page.items;
}

// Decisions -------------------------------------------------------------------

/**
 * DISABLED → PAUSED. The reason is optional (product rule), so an empty one
 * is not sent. The API may still refuse that with REASON_REQUIRED.
 */
export function approveAppeal(id: string, reason: string) {
  return api.post<ApiAdminAppeal>(`${APPEALS}/${id}/approve`, reason ? { reason } : {});
}

/** The chatbot stays DISABLED. The reason is required. */
export function rejectAppeal(id: string, reason: string) {
  return api.post<ApiAdminAppeal>(`${APPEALS}/${id}/reject`, { reason });
}
