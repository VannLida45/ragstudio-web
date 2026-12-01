// Works out the API calls that make the saved starter questions match the
// rows on screen. Only type imports, so the tests can load this file.

import type { StarterQuestion } from "@/features/chatbots/types";

export type StarterSyncPlan = {
  /** Saved questions that are no longer on screen. Sent first, to stay under the limit. */
  deletes: string[];
  /** Saved questions kept with new text. */
  edits: { id: string; text: string }[];
  /** New questions, in screen order. The API adds each one at the end. */
  adds: string[];
  /** Saved questions that stay, in their saved order. */
  kept: string[];
  /** Screen order: the id of a saved question, or null for the next added one. */
  rows: (string | null)[];
};

/**
 * The form holds plain strings, so questions are matched by text: a row whose
 * text is already saved keeps that question, even when it moved. Other rows
 * reuse the remaining saved questions (an edit), then new ones are added.
 * Saved questions that are left over are deleted.
 */
export function planStarterSync(
  saved: StarterQuestion[],
  texts: string[],
): StarterSyncPlan {
  const ordered = [...saved].sort((a, b) => a.position - b.position);
  const used = new Set<string>();
  const rows: (string | null)[] = texts.map((text) => {
    const same = ordered.find((q) => !used.has(q.id) && q.text === text);
    if (!same) return null;
    used.add(same.id);
    return same.id;
  });

  const free = ordered.filter((q) => !used.has(q.id));
  const edits: StarterSyncPlan["edits"] = [];
  const adds: string[] = [];
  texts.forEach((text, index) => {
    if (rows[index] !== null) return;
    const reuse = free.shift();
    if (reuse) {
      rows[index] = reuse.id;
      used.add(reuse.id);
      edits.push({ id: reuse.id, text });
    } else {
      adds.push(text);
    }
  });

  return {
    deletes: free.map((q) => q.id),
    edits,
    adds,
    kept: ordered.filter((q) => used.has(q.id)).map((q) => q.id),
    rows,
  };
}

/**
 * The ids to send to PUT .../starter-questions/order, or null when the saved
 * order already matches the screen. `addedIds` are the new ids, in the order
 * they were added.
 */
export function orderToSave(plan: StarterSyncPlan, addedIds: string[]) {
  const queue = [...addedIds];
  const wanted = plan.rows.map((id) => id ?? queue.shift() ?? "");
  const current = [...plan.kept, ...addedIds];
  return wanted.join() === current.join() ? null : wanted;
}
