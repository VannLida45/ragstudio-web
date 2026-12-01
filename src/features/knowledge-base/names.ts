// Document names: how they split and when one is already taken.
// No imports, so the unit tests can load this file.

/** A real file ending: a dot and a few letters or digits, nothing else. */
const EXTENSION = /^\.[a-z0-9]{1,8}$/i;

/**
 * "Refund policy 2026.pdf" → ["Refund policy 2026", ".pdf"].
 * A name without a file ending, such as a web address, is left whole.
 */
export function splitExtension(name: string): [string, string] {
  const dot = name.lastIndexOf(".");
  // A leading dot is part of the name, not an extension.
  if (dot <= 0) return [name, ""];

  const extension = name.slice(dot);
  if (!EXTENSION.test(extension)) return [name, ""];
  return [name.slice(0, dot), extension];
}

/** The full name again, with the extension it came with. */
export function joinExtension(base: string, extension: string): string {
  return `${base.trim()}${extension}`;
}

/**
 * True when another document already uses that name, ignoring the file
 * ending: "Billing FAQ.pdf" clashes with "Billing FAQ.docx", because the
 * owner sees the same name twice in the list.
 */
export function isBaseNameTaken(base: string, otherNames: string[]): boolean {
  const wanted = base.trim().toLowerCase();
  return otherNames.some(
    (other) => splitExtension(other)[0].trim().toLowerCase() === wanted,
  );
}

/** True when another document in this knowledge base already has that name. */
export function isNameTaken(name: string, otherNames: string[]): boolean {
  const wanted = name.trim().toLowerCase();
  return otherNames.some((other) => other.trim().toLowerCase() === wanted);
}

/** "https://help.acme.com/billing/" → "help.acme.com/billing". */
export function pageName(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

/** The smallest shape of a document the duplicate checks need. */
type NamedSource = { name: string; kind: "FILE" | "URL" };

/**
 * The document a dropped file would overwrite: same file name, ignoring case.
 * CLAUDE.md: a duplicate is asked about, never added twice.
 */
export function findDuplicateFile<T extends NamedSource>(
  fileName: string,
  documents: T[],
): T | null {
  const wanted = fileName.trim().toLowerCase();
  return (
    documents.find(
      (doc) => doc.kind === "FILE" && doc.name.trim().toLowerCase() === wanted,
    ) ?? null
  );
}

/** The page a pasted link would scrape again: same address, ignoring case. */
export function findDuplicateLink<T extends NamedSource>(
  url: string,
  documents: T[],
): T | null {
  const wanted = pageName(url).toLowerCase();
  return (
    documents.find(
      (doc) => doc.kind === "URL" && pageName(doc.name).toLowerCase() === wanted,
    ) ?? null
  );
}
