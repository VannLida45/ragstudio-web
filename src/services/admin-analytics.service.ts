// Admin reads from the analytics-notification service. Server side only.
// Dates are days ("2026-11-06") in `timeZone` (UTC when it is left out);
// `to` is the last day included.
import type {
  AdminCards,
  AdminChannels,
  LlmHealth,
} from "@/features/platform-overview/types";
import { api } from "@/lib/api";

/** Numbers for the Overview cards. */
export function getAdminCards(timeZone?: string) {
  return api.get<AdminCards>("/api/admin/analytics/cards", {
    params: { timezone: timeZone },
  });
}

/** Messages per channel, across every chatbot, between two days. */
export function getAdminChannels(from: string, to: string, timeZone?: string) {
  return api.get<AdminChannels>("/api/admin/analytics/channels", {
    params: { from, to, timezone: timeZone },
  });
}

/** Status of the LLM server. */
export function getLlmHealth() {
  return api.get<LlmHealth>("/api/admin/analytics/llm-health");
}
