// Reading the sources behind one answer out of a `done` event.
// The Playground and the guest channels both use this.
// No value imports, so the unit tests can load this file on its own.

import type { AnswerSource, SourceLocation } from "@/types/answer-source";

/**
 * The keys the `done` event carries the sources under.
 *
 * It sends more than one: `retrievedChunks` is everything the engine matched
 * and the list the answer numbers, `citations` the ones it actually quoted.
 * All of them are read and merged, so an answer that mentions (2) and (4)
 * shows both, not only the one the engine called a citation.
 *
 * `retrievedChunks` comes first because the answer's numbers follow it.
 */
const SOURCE_KEYS = ["retrievedChunks", "citations", "sources"] as const;

/** One source while it is being read, before it gets its number. */
type Draft = {
  key: string;
  markerNo: number | null;
  documentId: string | null;
  documentName: string;
  locationLabel: string;
  snippet: string;
  location: SourceLocation | null;
  url: string | null;
};

/** A whole number, or null for anything that is not one. */
function count(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Where the passage sits, as the API sends it. Null when it sent nothing, so
 * a viewer can tell "no location" from "every field empty".
 */
function readLocation(value: unknown): SourceLocation | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const location: SourceLocation = {
    pageNumber: count(item.pageNumber),
    sectionTitle: text(item.sectionTitle) || null,
    sheetName: text(item.sheetName) || null,
    rowStart: count(item.rowStart),
    rowEnd: count(item.rowEnd),
    lineStart: count(item.lineStart),
    lineEnd: count(item.lineEnd),
    sourceUrl: text(item.sourceUrl) || null,
  };
  return Object.values(location).some((field) => field !== null)
    ? location
    : null;
}

/** A trimmed string, or "" for anything that is not one. */
function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** A document id: a UUID. The same shape lib/file-proxy.ts checks. */
const DOCUMENT_ID_IN_PATH =
  /\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[/?#]|$)/i;

/**
 * The id of the cited document, which is what opens its file.
 *
 * The Playground sends a `documentId` field. A guest answer does not: its
 * citations carry only a `url`, and the id sits in that address, as in
 * `.../public/chat/<token>/sources/<documentId>`. Without reading it there,
 * every cited file on a public link and in the widget is reported as
 * "Preview is not available yet", even though the file can be fetched.
 *
 * Only a UUID is taken, so a `url` pointing at a web page (a scraped source)
 * never turns into a document id.
 */
function readDocumentId(
  item: Record<string, unknown>,
  url: string | null,
): string | null {
  const field = firstText(item, ["documentId"]);
  if (field) return field;
  const found = url?.match(DOCUMENT_ID_IN_PATH);
  return found ? found[1] : null;
}

/** The first of these fields that holds text. */
function firstText(item: Record<string, unknown>, names: string[]): string {
  for (const name of names) {
    const found = text(item[name]);
    if (found) return found;
  }
  return "";
}

/** Reads one entry. Null when there is nothing worth showing in it. */
function readOne(entry: unknown): Draft | null {
  if (!entry || typeof entry !== "object") return null;
  const item = entry as Record<string, unknown>;

  const documentName = firstText(item, ["documentName", "name", "title"]);
  if (!documentName) return null;

  const locationLabel = firstText(item, [
    "locationLabel",
    "location",
    "sourceUrl",
    "url",
  ]);
  const snippet = firstText(item, ["snippet", "passage", "content", "text"]);
  const location = readLocation(item.location);
  const chunkId = firstText(item, ["chunkId"]);
  const url = firstText(item, ["url", "downloadUrl", "fileUrl"]) || null;
  const documentId = readDocumentId(item, url);

  const markerNo =
    typeof item.markerNo === "number" && item.markerNo > 0
      ? item.markerNo
      : null;

  return {
    // The same passage can arrive in two of the lists, and must be listed
    // once. `chunkId` says so exactly; without it, two passages of one
    // document are told apart by where they are and by their citation
    // number. Leaving those out merged "(2)" and "(4)" of the same page into
    // one source, so an answer from two passages showed only one.
    key:
      chunkId ||
      [
        documentId || documentName,
        locationLabel,
        markerNo ?? "",
        snippet.slice(0, 120),
      ].join("#"),
    markerNo,
    documentId,
    documentName,
    locationLabel,
    snippet,
    location,
    url,
  };
}

/** Fills what the first copy of a source was missing from a later one. */
function merge(into: Draft, extra: Draft) {
  into.markerNo ??= extra.markerNo;
  into.documentId ??= extra.documentId;
  into.url ??= extra.url;
  into.location ??= extra.location;
  if (!into.locationLabel) into.locationLabel = extra.locationLabel;
  if (!into.snippet) into.snippet = extra.snippet;
}

/**
 * The sources of one answer, from the data of a `done` event.
 *
 * The fields are the ones the backend gave in `docs/frontend-answers.md`
 * (Q10): `{markerNo, documentId, documentName, snippet, locationLabel,
 * chunkId}`, the same shape as `ReportSourceResponse`. A few other spellings
 * are accepted, because the stream itself is not in Swagger yet.
 *
 * A payload this cannot read becomes an empty list, never an error: the owner
 * still gets the answer, only without its sources.
 */
export function readAnswerSources(payload: unknown): AnswerSource[] {
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  // The chatbot could not answer: what it searched did not hold the answer,
  // so showing those passages as "sources" would only mislead.
  if (record.unanswered === true) return [];

  // Every list the payload has, one after another, each passage only once.
  const drafts = new Map<string, Draft>();
  for (const key of SOURCE_KEYS) {
    const list = record[key];
    if (!Array.isArray(list)) continue;

    for (const entry of list) {
      const draft = readOne(entry);
      if (!draft) continue;

      const seen = drafts.get(draft.key);
      if (seen) merge(seen, draft);
      else drafts.set(draft.key, draft);
    }
  }
  if (drafts.size === 0) return [];

  // Numbers the answer already uses are kept; the rest fill the gaps, so no
  // two cards in the panel show the same number.
  const taken = new Set<number>();
  for (const draft of drafts.values()) {
    if (draft.markerNo !== null) taken.add(draft.markerNo);
  }
  let next = 1;
  for (const draft of drafts.values()) {
    if (draft.markerNo !== null) continue;
    while (taken.has(next)) next++;
    draft.markerNo = next;
    taken.add(next);
  }

  return (
    [...drafts.values()]
      .map(
        ({
          markerNo,
          documentId,
          documentName,
          locationLabel,
          snippet,
          location,
          url,
        }) => ({
          markerNo: markerNo as number,
          documentId,
          documentName,
          locationLabel,
          snippet,
          location,
          url,
        }),
      )
      // The citation numbers in the answer decide the order of the panel.
      .sort((a, b) => a.markerNo - b.markerNo)
  );
}
