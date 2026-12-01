// Sizes shown in the knowledge base.
// No imports, so the unit tests can load this file.

const KB = 1024;
const MB = KB * 1024;

/**
 * 12_288 → "12 KB", 1_240_000 → "1.2 MB", null → "—".
 * 1 KB is 1024 bytes, like the account storage and quota (5 GB), so the
 * sizes of the documents add up to the account's "used" number.
 */
export function formatFileSize(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / KB)} KB`;
  return `${Math.round((bytes / MB) * 10) / 10} MB`;
}

/**
 * ISO date to a short date in the viewer's language, e.g. "Oct 9, 2026".
 * No time zone is given, so the browser uses the viewer's own.
 */
export function formatDocumentDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "C4" → column 2, row 3 (both counted from 0). */
export function cellPosition(ref: string): { column: number; row: number } {
  const match = /^([A-Z]+)(\d+)$/i.exec(ref.trim());
  if (!match) return { column: -1, row: -1 };

  // "A" → 0, "B" → 1, ... "AA" → 26.
  let column = 0;
  for (const letter of match[1].toUpperCase()) {
    column = column * 26 + (letter.charCodeAt(0) - 64);
  }
  return { column: column - 1, row: Number(match[2]) - 1 };
}
