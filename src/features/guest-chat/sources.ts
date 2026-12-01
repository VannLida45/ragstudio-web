// What a reader is shown about one source.
// No value imports, so the unit tests can load this file on its own.

import type { SourceVisibility } from "@/constants/guest-chat";
import type { GuestSource } from "@/types/guest-chat";

/** A full web address inside a string, e.g. in "Geography, https://…". */
const ADDRESS = /https?:\/\/\S+/;

/**
 * The file types a knowledge base takes. The same list as
 * `ACCEPTED_FILE_TYPES` in constants, repeated here because this file has no
 * imports, so the unit tests can load it on its own.
 */
const FILE_TYPES = ["PDF", "DOCX", "TXT", "MD", "XLSX"];

/**
 * The public address of a source, when it has one.
 *
 * A scraped page carries its own address in `locationLabel`, which is a real
 * place a reader can open. An uploaded file has none.
 */
export function sourceAddress(source: GuestSource): string | null {
  return ADDRESS.exec(source.locationLabel)?.[0] ?? null;
}

/**
 * The badge beside a source: the file kind, or WEB for a scraped page.
 *
 * The API sends no file type, so it is read from the document name, the same
 * way the knowledge base shows one.
 */
export function sourceBadge(source: GuestSource): string {
  if (sourceAddress(source)) return "WEB";

  const extension = source.documentName.split(".").pop()?.toUpperCase() ?? "";
  const known =
    extension !== source.documentName.toUpperCase() &&
    FILE_TYPES.includes(extension);
  return known ? extension : "DOC";
}

/**
 * Where in the document the passage sits, for the line under its name.
 *
 * A scraped page's location is its address, which is already the title line,
 * so only what comes before it is worth repeating.
 */
export function sourceLocation(source: GuestSource): string {
  const address = sourceAddress(source);
  if (!address) return source.locationLabel;

  const before = source.locationLabel.replace(address, "").replace(/[,·\s]+$/, "").trim();
  return before || address;
}

/**
 * The page a passage is on, or null.
 *
 * The API says it in `location.pageNumber`. The label is read only when that
 * field is not there, for an answer that came back before it was added.
 */
export function sourcePage(source: GuestSource): number | null {
  const given = source.location?.pageNumber ?? 0;
  if (given > 0) return given;

  const found = /\bpage\s+(\d+)/i.exec(source.locationLabel);
  const page = found ? Number(found[1]) : 0;
  return page > 0 ? page : null;
}

/**
 * Our own address for the file of an uploaded document, or null for a
 * scraped page or a source sent without a documentId.
 *
 * `viewerBasePath` is `/c/<slug>/d` or `/w/<widgetKey>/d`. The route there
 * asks the Gateway for the file and passes it on, so the reader never needs
 * the file's private address. A PDF opens at the cited page.
 */
export function sourceFileAddress(
  viewerBasePath: string,
  source: GuestSource,
): string | null {
  if (!source.documentId || sourceAddress(source)) return null;

  const page = sourcePage(source);
  const type = sourceBadge(source);
  const query = new URLSearchParams();
  if (page) query.set("page", String(page));
  if (FILE_TYPES.includes(type)) query.set("type", type);

  const search = query.toString();
  return (
    `${viewerBasePath}/${encodeURIComponent(source.documentId)}` +
    (search ? `?${search}` : "") +
    (type === "PDF" && page ? `#page=${page}` : "")
  );
}

/**
 * True when the file can be drawn inside the page rather than downloaded.
 *
 * PDF and TXT are the browser's own; DOCX, Markdown and spreadsheets are
 * drawn by the libraries in components/ui/file-preview.tsx. Reading comes
 * first, and the file itself stays one click away for whoever wants it.
 */
export function showsInPage(source: GuestSource): boolean {
  // Kept here rather than imported: this file is loaded by the unit tests,
  // which cannot resolve "@/" value imports. The same list is in
  // components/ui/file-preview.tsx, which does the drawing.
  return ["PDF", "TXT", "MD", "DOCX", "XLSX"].includes(sourceBadge(source));
}

/**
 * How much of its sources this chatbot shares, read back from one answer.
 *
 * The API applies the chatbot's `sourceVisibility` itself: "Hidden" sends no
 * citations, "Name only" sends them without a `snippet`, and "Full document"
 * sends the matched text as well. The guest pages have no way to read the
 * setting (`GuestSessionResponse` does not carry it), and no need to: what
 * arrived already says what a reader may see.
 */
export function visibilityOf(sources: GuestSource[]): SourceVisibility {
  if (sources.length === 0) return "HIDDEN";
  return sources.some((source) => source.snippet) ? "FULL_DOCUMENT" : "NAME_ONLY";
}

/**
 * How much of its sources this chatbot shares, for one answer.
 *
 * `configured` is the chatbot's own "Source visibility" setting (Configuration
 * tab), as the guest session sends it. It wins: a chatbot set to "Full
 * document" still opens its documents when one answer happens to come back
 * without a passage, which `visibilityOf` alone would read as "Name only".
 *
 * NO-API: waiting for GuestSessionResponse.sourceVisibility. The guest
 * endpoints do not send the setting yet, so until they do the answer decides.
 */
export function sourceVisibilityOf(
  configured: SourceVisibility | null | undefined,
  sources: GuestSource[],
): SourceVisibility {
  return configured ?? visibilityOf(sources);
}

/**
 * Whether a reader may open the documents behind one answer.
 *
 * One rule, in one place: the chat view asks it to decide whether to hand
 * the panel an "open" handler, and the panel asks it to decide whether to
 * draw the control. When the two disagreed, the control went missing.
 */
export function canOpenSources(visibility: SourceVisibility): boolean {
  return visibility === "FULL_DOCUMENT";
}
