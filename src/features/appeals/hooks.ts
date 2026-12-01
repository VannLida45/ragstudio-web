"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { AdminAppealPage, AppealCounts } from "@/types/appeal";

/** Thrown by the hooks when our route answers with an error. */
export class AppealsError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.errorCode = errorCode;
  }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  // Signed out: the route guard sends the request on to the sign-in page.
  if (response.redirected) throw new AppealsError("HTTP_401");
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new AppealsError(problem?.errorCode ?? `HTTP_${response.status}`);
  }
  return response.json();
}

export type AppealListQuery = { status: string; page: number };

/**
 * One page of the appeal table. The page the server loaded is used as it is
 * while the query is the same. The old rows stay on screen while a new page loads.
 */
export function useAppealPage(
  query: AppealListQuery,
  initial: { query: AppealListQuery; data: AdminAppealPage | null },
) {
  const same =
    initial.data !== null &&
    query.status === initial.query.status &&
    query.page === initial.query.page;
  const status = query.status === "all" ? "" : query.status;

  return useQuery({
    queryKey: ["admin-appeals", query.status, query.page],
    initialData: same ? initial.data! : undefined,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: () =>
      getJson<AdminAppealPage>(`/admin/api/appeals?status=${status}&page=${query.page}`),
  });
}

/**
 * The three numbers above the table, for this month in the admin's time zone.
 * The server's numbers are used while the month range is the same.
 */
export function useAppealCounts(
  range: { from: string; to: string },
  initial: { range: { from: string; to: string }; data: AppealCounts },
) {
  const same = range.from === initial.range.from && range.to === initial.range.to;
  return useQuery({
    queryKey: ["admin-appeal-counts", range.from, range.to],
    initialData: same ? initial.data : undefined,
    retry: false,
    queryFn: () =>
      getJson<AppealCounts>(
        `/admin/api/appeals/counts?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`,
      ),
  });
}
