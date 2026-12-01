// Search, status filter, sort and paging for the chatbot list.
// Pure functions, so the screen component only holds state.

import { CHATBOT_PAGE_SIZE } from "@/constants/chatbot";
import type { ChatbotSort, ChatbotStatusFilter } from "@/types/chatbot";
import type { ChatbotSummary } from "./types";

export type ChatbotQuery = {
  search: string;
  status: ChatbotStatusFilter;
  sort: ChatbotSort;
  /** Page number, starting at 1. */
  page: number;
};

export const CHATBOT_QUERY_DEFAULTS: ChatbotQuery = {
  search: "",
  status: "ALL",
  sort: "CREATED_DESC",
  page: 1,
};

/** ISO dates in UTC sort correctly as plain text. */
function byCreated(a: ChatbotSummary, b: ChatbotSummary) {
  return a.createdAt.localeCompare(b.createdAt);
}

/** The design searches the bot name only ("Search by bot name"). */
function matchesSearch(bot: ChatbotSummary, search: string) {
  const term = search.trim().toLowerCase();
  return term === "" || bot.name.toLowerCase().includes(term);
}

// Equal dates or message counts fall back to the name, so the order never jumps around.
const compare: Record<ChatbotSort, (a: ChatbotSummary, b: ChatbotSummary) => number> = {
  CREATED_DESC: (a, b) => byCreated(b, a) || a.name.localeCompare(b.name),
  CREATED_ASC: (a, b) => byCreated(a, b) || a.name.localeCompare(b.name),
  NAME_ASC: (a, b) => a.name.localeCompare(b.name),
  NAME_DESC: (a, b) => b.name.localeCompare(a.name),
  MESSAGES_DESC: (a, b) =>
    b.messageCount - a.messageCount || a.name.localeCompare(b.name),
  MESSAGES_ASC: (a, b) =>
    a.messageCount - b.messageCount || a.name.localeCompare(b.name),
};

export type ChatbotPage = {
  /** The chatbots to show on this page. */
  rows: ChatbotSummary[];
  /** How many chatbots matched the search and the filter. */
  total: number;
  /** The page actually shown. Clamped, so deleting rows cannot leave an empty page. */
  page: number;
  pageCount: number;
};

/** Filter, sort, then cut the page, in that order. */
export function selectChatbots(all: ChatbotSummary[], query: ChatbotQuery): ChatbotPage {
  const matched = all.filter(
    (bot) =>
      matchesSearch(bot, query.search) &&
      (query.status === "ALL" || bot.status === query.status),
  );

  const sorted = [...matched].sort(compare[query.sort]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / CHATBOT_PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), pageCount);
  const start = (page - 1) * CHATBOT_PAGE_SIZE;

  return {
    rows: sorted.slice(start, start + CHATBOT_PAGE_SIZE),
    total: sorted.length,
    page,
    pageCount,
  };
}

export type ChatbotStats = {
  total: number;
  active: number;
  /** Built but not answering yet: DRAFT, PENDING or PAUSED. */
  notLive: number;
  disabled: number;
};

/** Counts for the four cards above the list. Always every chatbot, never the filtered set. */
export function countChatbots(all: ChatbotSummary[]): ChatbotStats {
  return {
    total: all.length,
    active: all.filter((bot) => bot.status === "ACTIVE").length,
    notLive: all.filter(
      (bot) =>
        bot.status === "DRAFT" ||
        bot.status === "PENDING" ||
        bot.status === "PAUSED",
    ).length,
    disabled: all.filter((bot) => bot.status === "DISABLED").length,
  };
}

/** How many chatbots each entry of the status menu would show. */
export function countByStatus(
  all: ChatbotSummary[],
): Record<ChatbotStatusFilter, number> {
  return {
    ALL: all.length,
    ACTIVE: all.filter((bot) => bot.status === "ACTIVE").length,
    PAUSED: all.filter((bot) => bot.status === "PAUSED").length,
    PENDING: all.filter((bot) => bot.status === "PENDING").length,
    DRAFT: all.filter((bot) => bot.status === "DRAFT").length,
    DISABLED: all.filter((bot) => bot.status === "DISABLED").length,
  };
}
