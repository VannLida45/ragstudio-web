"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ModerationQuery, ReportedChatbotsData } from "./types";

/** Thrown by the hook when our route answers with an error. */
export class ModerationError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.errorCode = errorCode;
  }
}

/**
 * One page of reported chatbots. The page the server loaded is used as it is
 * while the query is the same. The old rows stay on screen while a new page loads.
 */
export function useReportedChatbots(
  query: ModerationQuery,
  initial: { query: ModerationQuery; data: ReportedChatbotsData | null },
) {
  const same =
    initial.data !== null &&
    query.sort === initial.query.sort &&
    query.status === initial.query.status &&
    query.page === initial.query.page;

  return useQuery({
    queryKey: ["reported-chatbots", query.sort, query.status, query.page],
    initialData: same ? initial.data! : undefined,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: async (): Promise<ReportedChatbotsData> => {
      const response = await fetch(
        `/admin/api/moderation/chatbots?sort=${query.sort}&status=${query.status}&page=${query.page}`,
      );
      // Signed out: the route guard sends the request on to the sign-in page.
      if (response.redirected) throw new ModerationError("HTTP_401");
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new ModerationError(problem?.errorCode ?? `HTTP_${response.status}`);
      }
      return response.json();
    },
  });
}
