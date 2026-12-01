// Every API call for the admin "Platform analytics" page. Server side only.
// Days ("2026-11-06") are in `timeZone` (UTC when it is left out); `to` is the
// last day included.
import type {
  ApiChatbotCards,
  ApiModelUsage,
  ApiPlatformTrends,
  ApiTopUsers,
  ApiUserName,
} from "@/features/platform-analytics/types";
import { api } from "@/lib/api";

export type Granularity = "DAY" | "WEEK" | "MONTH";

export function getPlatformTrends(
  from: string,
  to: string,
  granularity: Granularity,
  timeZone?: string,
) {
  return api.get<ApiPlatformTrends>("/api/admin/analytics/trends", {
    params: { from, to, granularity, timezone: timeZone },
  });
}

export function getModelTokenUsage(
  from: string,
  to: string,
  granularity: Granularity,
  timeZone?: string,
) {
  return api.get<ApiModelUsage>("/api/admin/analytics/token-usage/models", {
    params: { from, to, granularity, timezone: timeZone },
  });
}

/** Users with the most tokens, highest first. `limit` is at most 50. */
export function getTopUsers(from: string, to: string, limit: number, timeZone?: string) {
  return api.get<ApiTopUsers>("/api/admin/analytics/top-users", {
    params: { from, to, limit, timezone: timeZone },
  });
}

/** The chatbot counts (with the count per status) from the summary cards. */
export function getChatbotCards(timeZone?: string) {
  return api.get<ApiChatbotCards>("/api/admin/analytics/cards", {
    params: { timezone: timeZone },
  });
}

/** Names, emails and chatbot counts of up to 100 users, in one call. */
export async function getUserNames(userIds: string[]) {
  const page = await api.get<{ items: ApiUserName[] }>("/api/admin/users", {
    params: { ids: userIds.join(","), size: userIds.length },
  });
  return page.items;
}
