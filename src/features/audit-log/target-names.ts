// Names for USER and CHATBOT targets the audit log API leaves empty.
// Only type imports, so the tests can load this file directly.

import type { AuditEntry } from "./types";

/** Targets whose name can be looked up by id. */
type NamedTarget = "USER" | "CHATBOT";

const ID_FIELD = {
  USER: "targetUserId",
  CHATBOT: "targetChatbotId",
} as const satisfies Record<NamedTarget, keyof AuditEntry>;

/**
 * The ids of `type` targets with no name, each once. A user's name is read
 * when the log loads, so it is null for a user with no full name. A chatbot's
 * name is the one saved at the time of the action, and the API left it empty.
 */
export function unnamedTargets(items: AuditEntry[], type: NamedTarget): string[] {
  const ids = items
    .filter((entry) => entry.targetType === type && !entry.targetName && entry[ID_FIELD[type]])
    .map((entry) => entry[ID_FIELD[type]] as string);
  return [...new Set(ids)];
}

/**
 * Fills the empty names from `names` (id → name). A target that is not in it
 * (deleted) keeps no name and shows "Unknown".
 */
export function fillTargetNames(
  items: AuditEntry[],
  type: NamedTarget,
  names: Map<string, string>,
): AuditEntry[] {
  return items.map((entry) => {
    const id = entry[ID_FIELD[type]];
    return entry.targetType === type && !entry.targetName && id
      ? { ...entry, targetName: names.get(id) ?? null }
      : entry;
  });
}
