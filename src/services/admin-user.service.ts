// Every API call for the admin Users screens. Server side only.
// Users and quotas come from the account service, the user's chatbots from the
// chatbot service and message counts from the analytics service.
import type { UserStatus } from "@/constants/users";
import type {
  ApiAdminUser,
  ApiAdminUserPage,
  ApiChatbotsUsage,
  ApiDefaultQuota,
  ApiOwnerChatbotPage,
  ApiUserSession,
  ApiUsersUsage,
  UsersQuery,
} from "@/features/users/types";
import { api, getFile } from "@/lib/api";

const USERS = "/api/admin/users";

// Reads ---------------------------------------------------------------------

/** One page of owners (role USER), with the filters of the Users table. */
export function getUsers(query: UsersQuery) {
  return api.get<ApiAdminUserPage>(USERS, { params: { role: "USER", ...query } });
}

/** How many owners there are, all or with one status. */
export async function countUsers(status?: UserStatus) {
  const page = await api.get<ApiAdminUserPage>(USERS, {
    params: { role: "USER", status, size: 1 },
  });
  return page.totalItems;
}

export function getUser(userId: string) {
  return api.get<ApiAdminUser>(`${USERS}/${userId}`);
}

/** Open Keycloak sessions, most recently seen first. */
export function getUserSessions(userId: string) {
  return api.get<ApiUserSession[]>(`${USERS}/${userId}/sessions`);
}

/** One user's profile photo. 404 when there is none. */
// NO-API: waiting for GET /api/admin/users/{userId}/avatar (account-service).
export function getUserAvatar(userId: string) {
  return getFile(`${USERS}/${userId}/avatar`);
}

export function getDefaultQuota() {
  return api.get<ApiDefaultQuota>("/api/admin/settings/default-quota");
}

/** Every chatbot of one owner, with its enabled channels. */
export function getOwnerChatbots(ownerId: string) {
  return api.get<ApiOwnerChatbotPage>("/api/admin/chatbots", {
    params: { ownerId, size: 100 },
  });
}

/** Messages per user between two days in `timeZone` (both included). Up to 100 users. */
export function getUsersMessages(userIds: string[], from: string, to: string, timeZone?: string) {
  return api.get<ApiUsersUsage>("/api/admin/analytics/users", {
    params: { userIds: userIds.join(","), from, to, timezone: timeZone },
  });
}

/** Messages per chatbot of one owner between two days in `timeZone` (both included). */
export function getOwnerChatbotMessages(
  ownerId: string,
  from: string,
  to: string,
  timeZone?: string,
) {
  return api.get<ApiChatbotsUsage>("/api/admin/analytics/chatbots", {
    params: { ownerId, from, to, timezone: timeZone },
  });
}

// Actions. Every one needs a reason, saved in the audit log. --------------------

export function suspendUser(userId: string, reason: string) {
  return api.post<ApiAdminUser>(`${USERS}/${userId}/suspend`, { reason });
}

export function reactivateUser(userId: string, reason: string) {
  return api.post<ApiAdminUser>(`${USERS}/${userId}/reactivate`, { reason });
}

export function resetUserMfa(userId: string, reason: string) {
  return api.post<void>(`${USERS}/${userId}/reset-mfa`, { reason });
}

/** Ends every Keycloak session of the user. */
export function forceLogoutUser(userId: string, reason: string) {
  return api.post<void>(`${USERS}/${userId}/logout`, { reason });
}

export function setUserQuota(
  userId: string,
  maxBots: number,
  maxStorageBytes: number,
  reason: string,
) {
  return api.put<ApiAdminUser>(`${USERS}/${userId}/quota`, {
    maxBots,
    maxStorageBytes,
    reason,
  });
}
