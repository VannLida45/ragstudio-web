// Turns the Users table filters into the query for GET /api/admin/users,
// and reads that query back from the URL of our own route.

import {
  SIGN_UP_METHODS,
  USER_INACTIVE_DAYS,
  USER_STATUSES,
  USERS_FILTER_ALL,
  USERS_PAGE_SIZE,
  type SignUpMethod,
  type UserStatus,
} from "@/constants/users";
import type { UsersQuery } from "./types";

export type UsersFilters = {
  status: string;
  signUp: string;
  overQuota: boolean;
  inactive: boolean;
};

export const DEFAULT_USERS_FILTERS: UsersFilters = {
  status: USERS_FILTER_ALL,
  signUp: USERS_FILTER_ALL,
  overQuota: false,
  inactive: false,
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The API query for the filters. "Inactive" means no sign-in for
 * USER_INACTIVE_DAYS or more; users who never signed in match too.
 * `now` is rounded down to the hour, so the server and the browser build the same query.
 */
export function buildUsersQuery(
  filters: UsersFilters,
  page: number,
  now: Date,
): UsersQuery {
  const query: UsersQuery = { page, size: USERS_PAGE_SIZE };
  if (filters.status !== USERS_FILTER_ALL) query.status = filters.status as UserStatus;
  if (filters.signUp !== USERS_FILTER_ALL) query.signupMethod = filters.signUp as SignUpMethod;
  if (filters.overQuota) query.overQuota = true;
  if (filters.inactive) {
    const hour = Math.floor(now.getTime() / 3_600_000) * 3_600_000;
    query.lastLoginBefore = new Date(hour - USER_INACTIVE_DAYS * DAY_MS).toISOString();
  }
  return query;
}

export function usersQueryToSearch(query: UsersQuery) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

/** Reads the query from our route's URL. Only known values are kept. Null for a bad value. */
export function parseUsersQuery(search: URLSearchParams): UsersQuery | null {
  const page = Number(search.get("page") ?? "0");
  if (!Number.isInteger(page) || page < 0) return null;
  const query: UsersQuery = { page, size: USERS_PAGE_SIZE };

  const status = search.get("status");
  if (status) {
    if (!(USER_STATUSES as readonly string[]).includes(status)) return null;
    query.status = status as UserStatus;
  }
  const signupMethod = search.get("signupMethod");
  if (signupMethod) {
    if (!(SIGN_UP_METHODS as readonly string[]).includes(signupMethod)) return null;
    query.signupMethod = signupMethod as SignUpMethod;
  }
  const overQuota = search.get("overQuota");
  if (overQuota) {
    if (overQuota !== "true") return null;
    query.overQuota = true;
  }
  const lastLoginBefore = search.get("lastLoginBefore");
  if (lastLoginBefore) {
    const date = new Date(lastLoginBefore);
    if (Number.isNaN(date.getTime())) return null;
    query.lastLoginBefore = date.toISOString();
  }
  return query;
}
