// Which files the knowledge base takes. Both upload boxes read this one file —
// the one on the Knowledge base tab and the one in the create wizard — so they
// can never turn away different files.
//
// No imports, so the unit tests can load this file.

/** File ending → its MIME type, for the file picker's own filter. */
const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".txt": "text/plain",
  ".md": "text/markdown",
};

/** react-dropzone's shape: MIME type → the file endings it covers. */
export const ACCEPT_MAP: Record<string, string[]> = Object.fromEntries(
  Object.entries(TYPES).map(([extension, mime]) => [mime, [extension]]),
);

/**
 * The `accept` attribute of a plain `<input type="file">`. The endings are in
 * it too, because a file picked from a drive can arrive with no MIME type.
 */
export const ACCEPT_ATTR = Object.entries(TYPES)
  .flatMap(([extension, mime]) => [mime, extension])
  .join(",");

/** Why a file cannot be added. */
export type FileProblem = "TYPE" | "SIZE";

/**
 * The problem with one file, or null when it can be added.
 *
 * The ending decides the type, not the MIME type the browser reports: a file
 * dragged in from some drives has no MIME type at all.
 */
export function fileProblem(
  file: { name: string; size: number },
  maxBytes: number,
): FileProblem | null {
  const name = file.name.toLowerCase();
  const known = Object.keys(TYPES).some((extension) => name.endsWith(extension));
  if (!known) return "TYPE";
  if (file.size > maxBytes) return "SIZE";
  return null;
}
