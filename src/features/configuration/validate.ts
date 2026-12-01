// Helpers shared by the Configuration tab and the create wizard.

import type { ChatbotConfig } from "@/types/chatbot";
import type { Translator } from "@/i18n/translator";
import type { ConfigValues } from "./schemas";

type Parsed<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly unknown[] } };

/**
 * Turns a Zod result into { fieldName: "first message" }.
 * Only the first message per field is kept, because each field shows one line.
 */
export function fieldErrors<T>(
  parsed: Parsed<T>,
): Partial<Record<keyof T, string>> {
  if (parsed.success) return {};

  const errors: Partial<Record<keyof T, string>> = {};
  for (const raw of parsed.error.issues) {
    const issue = raw as { path: (string | number)[]; message: string };
    const key = issue.path[0] as keyof T | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/**
 * Chunk changes that force a re-index, written for the confirm dialog.
 * Empty when nothing that affects indexing changed.
 */
export function reindexChanges(
  saved: Pick<ChatbotConfig, "chunkSize" | "chunkOverlap">,
  next: Pick<ConfigValues, "chunkSize" | "chunkOverlap">,
  t: Translator<"configuration.reindex">,
) {
  const changes: string[] = [];
  if (saved.chunkSize !== next.chunkSize) {
    changes.push(
      t("chunkSizeChange", { from: saved.chunkSize, to: next.chunkSize }),
    );
  }
  if (saved.chunkOverlap !== next.chunkOverlap) {
    changes.push(
      t("chunkOverlapChange", {
        from: saved.chunkOverlap,
        to: next.chunkOverlap,
      }),
    );
  }
  return changes;
}
