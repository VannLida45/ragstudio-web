import { z } from "zod";
import {
  ADMIN_APPEAL_COPY,
  APPEAL_DECISION_MAX,
  APPEAL_MESSAGE_MAX,
} from "@/constants/appeals";
import type { AppealDecisionKind } from "@/types/appeal";

/**
 * The owner's appeal message. It has no error text: the form shows its own,
 * in the owner's language, from `src/messages/<locale>/appeals.json`.
 */
export const appealSchema = z.object({
  message: z.string().trim().min(1).max(APPEAL_MESSAGE_MAX),
});

export type AppealValues = z.infer<typeof appealSchema>;

/** The admin's note on a decision: optional on approve, required on reject. */
export function appealDecisionSchema(kind: AppealDecisionKind) {
  const note = z
    .string()
    .trim()
    .max(APPEAL_DECISION_MAX, ADMIN_APPEAL_COPY.reasonTooLong);
  return z.object({
    note: kind === "reject" ? note.min(1, ADMIN_APPEAL_COPY.reasonMissing) : note,
  });
}
