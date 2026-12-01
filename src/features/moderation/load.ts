// Loads the data of the admin Moderation screens. Server side only.

import {
  MODERATION_FILTER_ALL,
  MODERATION_PAGE_SIZE,
  MODERATION_SORTS,
} from "@/constants/moderation";
import { ApiError } from "@/lib/api";
import {
  countDisabledChatbots,
  getAdminChatbot,
  getChatbotsByIds,
  getOpenReports,
  getOwner,
  getOwnersByIds,
  getReportedChatbots,
} from "@/services/admin-moderation.service";
import type {
  ModerationQuery,
  ModerationReview,
  ModerationSummary,
  ReportedChatbotsData,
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

/** The display name of a user: the full name, or the email when there is none. */
const nameOf = (user: { fullName: string | null; email: string }) =>
  user.fullName ?? user.email;

export async function loadModerationSummary(): Promise<ModerationSummary> {
  const [reports, reported, disabled] = await Promise.all([
    orNull(getOpenReports(undefined, 1)),
    orNull(getReportedChatbots(MODERATION_SORTS[0].value, 0, 1)),
    orNull(countDisabledChatbots()),
  ]);
  return {
    openReports: reports?.totalItems ?? null,
    reportedChatbots: reported?.totalItems ?? null,
    disabledChatbots: disabled,
  };
}

/**
 * One page of reported chatbots, with their names, status, channels and owners
 * joined in two more calls. Throws ApiError when the page itself cannot be loaded.
 */
export async function loadReportedChatbots(
  query: ModerationQuery,
): Promise<ReportedChatbotsData> {
  const page = await getReportedChatbots(
    query.sort,
    query.page,
    MODERATION_PAGE_SIZE,
    query.status === MODERATION_FILTER_ALL ? undefined : query.status,
  );
  const ids = page.items.map((item) => item.chatbotId);
  const chatbots = ids.length ? await orNull(getChatbotsByIds(ids)) : null;
  const ownerIds = [...new Set(chatbots?.items.map((bot) => bot.ownerId) ?? [])];
  const owners = ownerIds.length ? await orNull(getOwnersByIds(ownerIds)) : null;

  const botById = new Map(chatbots?.items.map((bot) => [bot.id, bot]));
  const ownerById = new Map(owners?.map((owner) => [owner.userId, owner]));
  return {
    totalItems: page.totalItems,
    rows: page.items.map((item) => {
      const bot = botById.get(item.chatbotId);
      const owner = bot ? ownerById.get(bot.ownerId) : undefined;
      return {
        id: item.chatbotId,
        openReports: item.openReports,
        lastReportAt: item.lastReportAt,
        name: bot?.name ?? null,
        status: bot?.status ?? null,
        channels: bot?.channels ?? [],
        owner: owner ? { name: nameOf(owner), email: owner.email } : null,
      };
    }),
  };
}

/** Everything the review page shows. Throws ApiError when the chatbot cannot be loaded (404 included). */
export async function loadReview(chatbotId: string): Promise<ModerationReview> {
  const [chatbot, reports] = await Promise.all([
    getAdminChatbot(chatbotId),
    orNull(getOpenReports(chatbotId)),
  ]);
  const owner = await orNull(getOwner(chatbot.ownerId));
  return {
    chatbot,
    owner: owner
      ? { name: nameOf(owner), email: owner.email, suspended: owner.status === "SUSPENDED" }
      : null,
    reports: reports?.items ?? null,
    openReports: reports?.totalItems ?? null,
  };
}
