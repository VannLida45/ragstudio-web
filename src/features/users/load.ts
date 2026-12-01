// Loads the data of the admin Users screens. Server side only.

import { ApiError } from "@/lib/api";
import { getViewerTimeZone } from "@/lib/viewer-time-zone";
import { zoneToday } from "@/lib/zone-day";
import {
  countUsers,
  getDefaultQuota,
  getOwnerChatbotMessages,
  getOwnerChatbots,
  getUser,
  getUserSessions,
  getUsers,
  getUsersMessages,
} from "@/services/admin-user.service";
import { monthToDate } from "./units";
import type {
  UserDetailData,
  UsersPageData,
  UsersQuery,
  UsersSummaryCounts,
} from "./types";

/**
 * The result of a call, or null when the API refused it, so one failed part
 * does not break the page. Any other error is thrown again, because Next.js
 * uses its own errors to find out that a page must render on each request.
 */
async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** The four numbers above the table. */
export async function loadUsersSummary(): Promise<UsersSummaryCounts> {
  const [total, active, unverified, suspended] = await Promise.all([
    orNull(countUsers()),
    orNull(countUsers("ACTIVE")),
    orNull(countUsers("UNVERIFIED")),
    orNull(countUsers("SUSPENDED")),
  ]);
  return { total, active, unverified, suspended };
}

/**
 * One page of the table, with each user's messages this month (UTC).
 * Throws ApiError when the users themselves cannot be loaded.
 */
export async function loadUsersPage(
  query: UsersQuery,
  now: Date,
): Promise<UsersPageData> {
  const page = await getUsers(query);
  const ids = page.items.map((user) => user.userId);
  // This month in the viewer's time zone, which the API is told.
  const timeZone = await getViewerTimeZone();
  const { from, to } = monthToDate(zoneToday(now, timeZone));
  const usage = ids.length
    ? await orNull(getUsersMessages(ids, from, to, timeZone))
    : null;
  return {
    users: page.items,
    totalItems: page.totalItems,
    messages: ids.length === 0
      ? {}
      : usage
        ? Object.fromEntries(usage.users.map((u) => [u.userId, u.messages]))
        : null,
  };
}

/** Everything on the user detail page. Throws ApiError when the user cannot be loaded (404 included). */
export async function loadUserDetail(
  userId: string,
  now: Date,
): Promise<UserDetailData> {
  const timeZone = await getViewerTimeZone();
  const { from, to } = monthToDate(zoneToday(now, timeZone));
  const [user, sessions, chatbots, chatbotUsage, userUsage, defaultQuota] =
    await Promise.all([
      getUser(userId),
      orNull(getUserSessions(userId)),
      orNull(getOwnerChatbots(userId)),
      orNull(getOwnerChatbotMessages(userId, from, to, timeZone)),
      orNull(getUsersMessages([userId], from, to, timeZone)),
      orNull(getDefaultQuota()),
    ]);
  return {
    user,
    sessions,
    chatbots: chatbots?.items ?? null,
    chatbotMessages: chatbotUsage
      ? Object.fromEntries(chatbotUsage.chatbots.map((c) => [c.chatbotId, c.messages]))
      : null,
    messagesThisMonth: userUsage
      ? (userUsage.users.find((u) => u.userId === userId)?.messages ?? 0)
      : null,
    defaultQuota,
  };
}
