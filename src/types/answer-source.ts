// One source behind a chat answer. The Playground and the guest channels read
// the same `done` event, so they read it into the same shape.

/**
 * One passage the engine matched, as the chat service sends it.
 *
 * The API decides how much a reader may see: a chatbot set to "Name only"
 * sends no `snippet`, and one set to "Hidden" sends no citations at all. So
 * the screens show what arrived and never filter by themselves.
 */
export type AnswerSource = {
  /** The citation number used in the answer text, counted from 1. */
  markerNo: number;
  /** Which document it came from. Null when the API left it out. */
  documentId: string | null;
  documentName: string;
  /** Where in the document, e.g. "Geography, https://en.wikipedia.org/…". */
  locationLabel: string;
  /** The matched text. Only sent when the chatbot shares full documents. */
  snippet: string;
  /**
   * Where in the document the passage sits, in parts a viewer can act on.
   * Only the fields that apply to the document's type are set.
   */
  location: SourceLocation | null;
  /**
   * The link the API sends with a source, or null when the chatbot does not
   * share its documents (anything but "Full document").
   *
   * For a guest it is now a stable chat-service address
   * (`{base}/public/chat/{publicToken}/sources/{documentId}?page=3`), not the
   * old presigned one. It still answers with a redirect to the file on a
   * private network, which a reader's browser cannot reach, so the guest
   * pages open a document through our own route instead (see
   * `sourceFileAddress` in features/guest-chat/sources.ts). The Playground
   * sends no `url`: the owner asks for one per click
   * (services/document.service.ts, getDocumentSourceUrl).
   */
  url: string | null;
};

/**
 * Where a cited passage sits in its document.
 *
 * A PDF gives a page, a DOCX or MD the nearest heading, an XLSX a sheet and
 * rows, a TXT a line range, and a scraped page its own address. Everything
 * else is null.
 */
export type SourceLocation = {
  pageNumber: number | null;
  sectionTitle: string | null;
  sheetName: string | null;
  rowStart: number | null;
  rowEnd: number | null;
  lineStart: number | null;
  lineEnd: number | null;
  /** The address of the page a scraped source came from. */
  sourceUrl: string | null;
};
