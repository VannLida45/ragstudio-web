// The JSON the knowledge service returns, and how the screen reads it.
// (https://docs-knowledge.ragstudio-kshrd.site/v3/api-docs)

import type { DocumentStatus, KnowledgeSource } from "@/types/knowledge-base";

/** What kind of file a document came from. WEB is a scraped page. */
export type DocumentType = "PDF" | "DOCX" | "TXT" | "MD" | "XLSX" | "WEB";

/** One document: DocumentResponse. */
export type DocumentResponse = {
  id: string;
  name: string;
  type: DocumentType;
  /** The page address, for a WEB document. */
  sourceUrl: string | null;
  /** null for a web page. */
  sizeBytes: number | null;
  status: DocumentStatus;
  failedReason: string | null;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
};

/** GET …/documents: PageResponseDocumentResponse. */
export type DocumentPage = {
  items: DocumentResponse[];
  page: number;
  size: number;
  totalItems: number;
};

/** How a crawl job is going: CrawlJobResponse. */
export type CrawlJob = {
  id: string;
  status: "QUEUED" | "CRAWLING" | "READY" | "IMPORTED" | "FAILED";
  failedReason: string | null;
  createdAt: string;
  finishedAt: string | null;
  /** Missing when the job failed before any page was read. */
  pages: CrawlPage[] | null;
};

/** One page of a crawl job: CrawlPageResponse. */
export type CrawlPage = {
  id: string;
  url: string;
  title: string | null;
  content: string | null;
  status: "FETCHED" | "FAILED";
  failedReason: string | null;
  selected: boolean;
  documentId: string | null;
};

/** What importing one page did: PageImportResult. */
export type PageImportResult = {
  pageId: string;
  url: string;
  outcome: "IMPORTED" | "DUPLICATE" | "FAILED";
  documentId: string | null;
  existingDocumentId: string | null;
  reason: string | null;
};

/** What importing the pages did: ImportPagesResponse. */
export type ImportPagesResult = {
  crawlJobId: string;
  /** Missing when the import failed before any page was read. */
  results: PageImportResult[] | null;
};

/**
 * One API document as the screen reads it.
 *
 * The names differ in four places: `failedReason` is the screen's
 * `failureReason`, `chunkCount` its `chunks`, `createdAt` its `uploadedAt`,
 * and `updatedAt` counts as the last indexing only once the document is READY.
 */
export function toKnowledgeSource(document: DocumentResponse): KnowledgeSource {
  const isPage = document.type === "WEB";

  return {
    id: document.id,
    kind: isPage ? "URL" : "FILE",
    name: document.name,
    typeLabel: isPage ? "Web page" : document.type,
    // Only a scraped page has one, and it is the one thing about a document
    // the owner can really open today.
    sourceUrl: document.sourceUrl,
    sizeBytes: document.sizeBytes,
    status: document.status,
    failureReason: document.failedReason ?? null,
    chunks: document.chunkCount,
    uploadedAt: document.createdAt,
    lastIndexedAt: document.status === "READY" ? document.updatedAt : null,
  };
}
