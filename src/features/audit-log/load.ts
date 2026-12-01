// Loads one page of the audit log, with names for USER and CHATBOT targets
// the API leaves empty. Server side only.

import { ApiError } from "@/lib/api";
import { getAuditLogs, getUsersByIds } from "@/services/admin-audit-log.service";
import { getChatbotsByIds } from "@/services/admin-moderation.service";
import { fillTargetNames, unnamedTargets } from "./target-names";
import type { AuditLogPage, AuditLogQuery } from "./types";

/** id → name, or an empty map when there is nothing to ask or the call failed. */
async function lookUp(ids: string[], call: (ids: string[]) => Promise<Map<string, string>>) {
  if (ids.length === 0) return new Map<string, string>();
  try {
    return await call(ids);
  } catch (error) {
    // Without the names the rows still show, with "Unknown" as before.
    if (error instanceof ApiError) return new Map<string, string>();
    throw error;
  }
}

export async function loadAuditLogs(query: AuditLogQuery): Promise<AuditLogPage> {
  const page = await getAuditLogs(query);
  const [users, chatbots] = await Promise.all([
    lookUp(unnamedTargets(page.items, "USER"), async (ids) => {
      const list = await getUsersByIds(ids);
      // A user with no full name shows their email.
      return new Map(list.map((user) => [user.userId, user.fullName || user.email]));
    }),
    lookUp(unnamedTargets(page.items, "CHATBOT"), async (ids) => {
      const list = await getChatbotsByIds(ids);
      return new Map(list.items.map((bot) => [bot.id, bot.name]));
    }),
  ]);
  const items = fillTargetNames(fillTargetNames(page.items, "USER", users), "CHATBOT", chatbots);
  return { ...page, items };
}
