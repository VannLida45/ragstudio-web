"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usersQueryToSearch } from "./filters";
import type { UsersPageData, UsersQuery } from "./types";

/** Thrown by the hook when our route answers with an error. */
export class UsersError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.errorCode = errorCode;
  }
}

/**
 * One page of the Users table. The page the server loaded is used as it is
 * while the query is the same, so nothing is fetched twice. The old rows stay
 * on screen while a new page loads.
 */
export function useUsers(
  query: UsersQuery,
  initial: { query: UsersQuery; data: UsersPageData | null },
) {
  const search = usersQueryToSearch(query);
  const useInitial = initial.data !== null && search === usersQueryToSearch(initial.query);

  return useQuery({
    queryKey: ["admin-users", search],
    initialData: useInitial ? initial.data! : undefined,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: async (): Promise<UsersPageData> => {
      const response = await fetch(`/admin/api/users?${search}`);
      // Signed out: the route guard sends the request on to the sign-in page.
      if (response.redirected) throw new UsersError("HTTP_401");
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new UsersError(problem?.errorCode ?? `HTTP_${response.status}`);
      }
      return response.json();
    },
  });
}
