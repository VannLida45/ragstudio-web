import type { PillTone } from "@/components/ui/status-pill";
import type { DocumentStatus } from "@/types/knowledge-base";

/** Pill color for each document status. */
export const DOCUMENT_STATUS_TONE: Record<DocumentStatus, PillTone> = {
  READY: "success",
  PROCESSING: "info",
  QUEUED: "neutral",
  FAILED: "danger",
};

/** File types the knowledge base accepts. */
export const ACCEPTED_FILE_TYPES = ["PDF", "DOCX", "TXT", "MD", "XLSX"];

/** Largest single file, in megabytes. */
export const MAX_FILE_SIZE_MB = 20;

/** The same limit in bytes. 1 MB is 1024 × 1024 bytes, like the sizes shown on screen. */
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/** Documents per page in the document list. */
export const DOCUMENT_PAGE_SIZE = 5;

/** A web import takes between these many links. One link is one page. */
export const MIN_IMPORT_URLS = 1;
export const MAX_IMPORT_URLS = 10;

/** Example address in the import box. An address, so it is not translated. */
export const IMPORT_URL_PLACEHOLDER = "https://help.acme.com/refunds";

/** "PDF, DOCX, TXT, MD or XLSX", for a sentence. */
const FILE_TYPE_LIST = `${ACCEPTED_FILE_TYPES.slice(0, -1).join(", ")} or ${
  ACCEPTED_FILE_TYPES[ACCEPTED_FILE_TYPES.length - 1]
}`;

/**
 * English text for the two places that cannot read the message files yet.
 * The Knowledge base tab itself reads `src/messages/<locale>/knowledgeBase.json`.
 *
 * - The upload step of the create wizard (features/chatbots).
 * - The document preview pane when a guest opens a cited source: guest pages
 *   have no translations, so the pane falls back to these.
 */
export const KNOWLEDGE_BASE_COPY = {
  // Create wizard --------------------------------------------------------
  dropzone: "Drag files here, or browse",
  fileRules: `${ACCEPTED_FILE_TYPES.join(", ")} up to ${MAX_FILE_SIZE_MB} MB each.`,
  // CLAUDE.md: never write "crawl" in UI text.
  urlRules: `Add ${MIN_IMPORT_URLS}–${MAX_IMPORT_URLS} links. One link is one page — pages they link to are not scraped.`,
  // Why a dropped file was not uploaded. Shown on its own line in the list.
  rejectedType: `Not a ${FILE_TYPE_LIST} file`,
  rejectedSize: `Larger than ${MAX_FILE_SIZE_MB} MB`,
  skippable:
    "You can skip this step and add documents later. A chatbot needs at least one ready document before you can publish it.",

  // Preview pane defaults --------------------------------------------------
  webPage: "Web page",
  // A file with no address to read it from (a guest citation sent without a
  // documentId).
  previewOpenFile: "Open file",
  previewNoInlineTitle: "This file opens in a new tab",
  previewNoInlineText:
    "Your browser cannot show this file type here. Open it to read it.",
  previewUnavailableTitle: "Preview is not available yet",
  previewUnavailableText:
    "This chatbot answers from this document, but its file cannot be opened here.",
  previewIndexed: (chunks: number) =>
    `${chunks} chunk${chunks === 1 ? "" : "s"} indexed`,
  previewNotIndexed: "Not indexed yet",
  previewPageAddress: "Page address",
  previewOpenPage: "Open page",
  // Read by the owner's knowledge base and by a guest reading a cited
  // source, so it names neither.
  previewOpenPageHint:
    "The page opens in a new tab, so this one stays open.",
  previewPageMissing:
    "This page was imported without its address, so it cannot be opened.",
  previewOpensNewTab: "(opens in a new tab)",
  previewFactStatus: "Status",
  previewFactIndexing: "Indexing",
  previewFactType: "Type",
  previewFactSize: "Size",
  previewFactFailed: "Failed",
} as const;
