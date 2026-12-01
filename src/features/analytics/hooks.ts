import { useQuery } from "@tanstack/react-query";
import { ACTIVE_SESSIONS_REFRESH_MS } from "@/constants/analytics";
import type {
  AnalyticsOverview,
  AnswerQuality,
  OverviewLoadError,
  UnansweredEntry,
} from "./types";

/** The same numbers are not loaded again within this time. */
const ANALYTICS_STALE_MS = 60_000;

/** Calls one of our own analytics routes. The error message is an OverviewLoadError. */
async function fetchAnalytics<T>(path: string, chatbotId: string): Promise<T> {
  const response = await fetch(
    `${path}?chatbotId=${encodeURIComponent(chatbotId)}`,
  );
  if (!response.ok) {
    const reason: OverviewLoadError =
      response.status === 401 ? "sign-in" : "failed";
    throw new Error(reason);
  }
  return response.json();
}

/** Overview numbers for the chosen chatbot. Runs in the browser, through our own route. */
export function useAnalyticsOverview(
  chatbotId: string,
  options: { initialData?: AnalyticsOverview },
) {
  return useQuery({
    queryKey: ["analytics", "overview", chatbotId],
    initialData: options.initialData,
    staleTime: ANALYTICS_STALE_MS,
    retry: false,
    queryFn: () =>
      fetchAnalytics<AnalyticsOverview>("/api/analytics/overview", chatbotId),
  });
}

/**
 * Sessions chatting right now. Starts from the number in the Overview data,
 * then reloads every ACTIVE_SESSIONS_REFRESH_MS while the browser tab is visible.
 */
export function useActiveSessions(
  chatbotId: string,
  initial: { count: number | null; loadedAt: string },
) {
  return useQuery({
    queryKey: ["analytics", "active-sessions", chatbotId],
    initialData: initial.count ?? undefined,
    initialDataUpdatedAt: new Date(initial.loadedAt).getTime(),
    staleTime: ACTIVE_SESSIONS_REFRESH_MS,
    refetchInterval: ACTIVE_SESSIONS_REFRESH_MS,
    retry: false,
    queryFn: async () => {
      const data = await fetchAnalytics<{ activeSessions: number }>(
        "/api/analytics/active-sessions",
        chatbotId,
      );
      return data.activeSessions;
    },
  });
}

/** Feedback, unanswered questions and reports for the chosen chatbot. */
export function useAnswerQuality(chatbotId: string) {
  return useQuery({
    queryKey: ["analytics", "answer-quality", chatbotId],
    staleTime: ANALYTICS_STALE_MS,
    retry: false,
    queryFn: () =>
      fetchAnalytics<AnswerQuality>("/api/analytics/answer-quality", chatbotId),
  });
}

/** Rows of the "All unanswered questions" page for the chosen chatbot. */
export function useUnansweredQuestions(
  chatbotId: string,
  options: { initialData?: UnansweredEntry[] },
) {
  return useQuery({
    queryKey: ["analytics", "unanswered", chatbotId],
    initialData: options.initialData,
    staleTime: ANALYTICS_STALE_MS,
    retry: false,
    queryFn: () =>
      fetchAnalytics<UnansweredEntry[]>("/api/analytics/unanswered", chatbotId),
  });
}
