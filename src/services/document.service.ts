// Every API call for the knowledge base: reads, saves and web import. Server side only.
import type { DocumentSummary } from "@/features/analytics/types";
import type {
  CrawlJob,
  DocumentPage,
  ImportPagesResult,
} from "@/features/knowledge-base/types";
import { api } from "@/lib/api";

/** Document counts, storage and index size of one chatbot, in one call. */
export function getDocumentSummary(chatbotId: string) {
  return api.get<DocumentSummary>(
    `/api/knowledge/chatbots/${chatbotId}/documents/summary`,
  );
}

/** How many documents one page of the knowledge base screen asks for. */
export const DOCUMENT_FETCH_SIZE = 100;

/**
 * Every document of one chatbot.
 *
 * The screen searches, filters and pages in the browser, and its counters
 * (ready, indexing, failed, storage used) need all of them, so this asks for
 * one large page, newest first.
 */
export function getDocuments(chatbotId: string) {
  return api.get<DocumentPage>(
    `/api/knowledge/chatbots/${chatbotId}/documents`,
    { params: { size: DOCUMENT_FETCH_SIZE, sort: "createdAt,desc" } },
  );
}

/** GET .../source-url: a short-lived address of one document's file. */
type SourceUrlResponse = { url: string; expiresAt: string };

/**
 * Where the file of one of my documents can be read, for the knowledge base
 * preview. The address is on MinIO's private network, so the browser never
 * gets it: our file route reads it and passes the file on.
 */
export async function getDocumentFileAddress(
  chatbotId: string,
  documentId: string,
) {
  const { url } = await api.get<SourceUrlResponse>(
    `/api/knowledge/chatbots/${encodeURIComponent(chatbotId)}/documents/${encodeURIComponent(documentId)}/source-url`,
  );
  return url;
}

// Saves -----------------------------------------------------------------------

function documentsPath(chatbotId: string) {
  return `/api/knowledge/chatbots/${chatbotId}/documents`;
}

export function renameDocument(chatbotId: string, documentId: string, name: string) {
  return api.patch(`${documentsPath(chatbotId)}/${documentId}`, { name });
}

export function deleteDocument(chatbotId: string, documentId: string) {
  return api.delete(`${documentsPath(chatbotId)}/${documentId}`);
}

/** Indexes a failed document again. */
export function retryDocument(chatbotId: string, documentId: string) {
  return api.post(`${documentsPath(chatbotId)}/${documentId}/retry`);
}

/** Scrapes one web page again. */
export function refreshDocument(chatbotId: string, documentId: string) {
  return api.post(`${documentsPath(chatbotId)}/${documentId}/refresh`);
}

// Web import: start the job, watch it, then import its pages ------------------

/** Starts scraping 1 to 10 addresses. One link is one page. */
export function startCrawlJob(chatbotId: string, urls: string[]) {
  return api.post<CrawlJob>(`/api/knowledge/chatbots/${chatbotId}/crawl-jobs`, { urls });
}

export function getCrawlJob(chatbotId: string, crawlJobId: string) {
  return api.get<CrawlJob>(
    `/api/knowledge/chatbots/${chatbotId}/crawl-jobs/${crawlJobId}`,
  );
}

export function importCrawlJobPages(chatbotId: string, crawlJobId: string, pageIds: string[]) {
  return api.post<ImportPagesResult>(
    `/api/knowledge/chatbots/${chatbotId}/crawl-jobs/${crawlJobId}/import`,
    { pageIds },
  );
}
