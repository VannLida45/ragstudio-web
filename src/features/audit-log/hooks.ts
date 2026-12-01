"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { auditQueryToSearch, sameAuditQuery } from "./filters";
import type { AuditLogInitial, AuditLogPage, AuditLogQuery } from "./types";

/** Thrown by the hook when our route answers with an error. */
export class AuditLogError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.errorCode = errorCode;
  }
}

/**
 * One page of the audit log for the current filters. The page the server
 * loaded is used as it is while the query is the same, so nothing is fetched
 * twice. The old rows stay on screen while a new page loads.
 */
export function useAuditLogs(query: AuditLogQuery, initial: AuditLogInitial) {
  const useInitial = initial.logs !== null && sameAuditQuery(query, initial.query);

  return useQuery({
    queryKey: ["audit-logs", auditQueryToSearch(query)],
    initialData: useInitial ? initial.logs! : undefined,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: async (): Promise<AuditLogPage> => {
      const response = await fetch(`/admin/api/audit-logs?${auditQueryToSearch(query)}`);
      // Signed out: the route guard sends the request on to the sign-in page.
      if (response.redirected) throw new AuditLogError("HTTP_401");
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new AuditLogError(problem?.errorCode ?? `HTTP_${response.status}`);
      }
      return response.json();
    },
  });
}
