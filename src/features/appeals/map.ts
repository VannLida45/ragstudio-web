// Turns the appeal API rows into what the owner and admin screens show.
// Only type imports, so the tests can load this file.

import type { AdminAppeal, ApiAdminAppeal, ApiAppeal, Appeal } from "@/types/appeal";

export type Person = { userId: string; email: string; fullName: string | null };

/** The display name of a user: the full name, or the email when there is none. */
const nameOf = (person: Person) => person.fullName ?? person.email;

/** Every user id a page of appeals needs a name for: the owners and the admins who decided. */
export function peopleIds(appeals: ApiAdminAppeal[]) {
  const ids = new Set<string>();
  for (const appeal of appeals) {
    ids.add(appeal.ownerId);
    if (appeal.decidedBy) ids.add(appeal.decidedBy);
  }
  return [...ids];
}

/** One appeal for the screen. `people` is null when the names could not be loaded. */
export function toAdminAppeal(
  appeal: ApiAdminAppeal,
  people: Map<string, Person> | null,
): AdminAppeal {
  const owner = people?.get(appeal.ownerId);
  const decider = appeal.decidedBy ? people?.get(appeal.decidedBy) : undefined;
  return {
    id: appeal.id,
    status: appeal.status,
    chatbot: {
      id: appeal.chatbotId,
      name: appeal.chatbotName,
      status: appeal.chatbotStatus,
    },
    owner: owner ? { name: nameOf(owner), email: owner.email } : null,
    message: appeal.message,
    submittedAt: appeal.createdAt,
    disableReason: appeal.chatbotDisabledReason,
    decision:
      appeal.status !== "PENDING" && appeal.decidedAt
        ? {
            by: decider ? nameOf(decider) : null,
            at: appeal.decidedAt,
            note: appeal.decisionReason,
          }
        : null,
  };
}

/** One appeal for the owner's dialog. */
export function toAppeal(appeal: ApiAppeal): Appeal {
  return {
    id: appeal.id,
    chatbotId: appeal.chatbotId,
    status: appeal.status,
    message: appeal.message,
    submittedAt: appeal.createdAt,
    reviewedAt: appeal.decidedAt,
    rejectionReason: appeal.decisionReason,
  };
}
