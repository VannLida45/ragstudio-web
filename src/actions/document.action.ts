"use server";

// Saves for the knowledge base: rename, delete, retry, scrape again, and
// importing web pages. Uploading a file does not go through a server action,
// because actions take 1 MB and a document may be 20 MB: it goes through the
// route handlers under app/api/chatbots/[chatbotId]/documents.

import type { CrawlJob, ImportPagesResult } from "@/features/knowledge-base/types";
import { revalidateChatbotPages, revalidateDashboard } from "./revalidate";
import { ApiError } from "@/lib/api";
import * as documents from "@/services/document.service";

export type DocumentActionResult = { errorCode?: string };

/**
 * Everything that shows this chatbot's documents or its status.
 *
 * Adding the first READY document moves the chatbot DRAFT -> PENDING, and
 * deleting the last one moves it back, which the Channels page gates its
 * cards on. Every upload and delete changes storage, which the dashboard
 * shows against the quota.
 */
async function revalidateDocuments(chatbotId: string) {
  await revalidateChatbotPages(chatbotId);
  await revalidateDashboard();
}

/**
 * The code to show for a failed call. An ApiError carries its own; anything
 * else is a problem on our side and becomes INTERNAL_ERROR.
 *
 * Nothing in this file throws, on purpose: the screen calls these inside a
 * transition, and a throw there replaces the whole page with the error
 * screen ("Internal server error") instead of showing a toast.
 */
function errorCodeOf(error: unknown, where: string): string {
  if (error instanceof ApiError) return error.errorCode;
  console.error(`[documents] ${where} failed:`, error);
  return "INTERNAL_ERROR";
}

/** Runs one call, turning a failure into its error code. */
async function run<T>(
  chatbotId: string,
  call: () => Promise<T>,
  where: string,
): Promise<DocumentActionResult> {
  try {
    await call();
  } catch (error) {
    return { errorCode: errorCodeOf(error, where) };
  }
  await revalidateDocuments(chatbotId);
  return {};
}

export async function renameDocument(
  chatbotId: string,
  documentId: string,
  name: string,
) {
  return run(
    chatbotId,
    () => documents.renameDocument(chatbotId, documentId, name.trim()),
    "rename",
  );
}

/**
 * Deletes one document. When it was the last one the chatbot goes back to
 * DRAFT, so its channels stop answering until a new document is added.
 */
export async function deleteDocument(chatbotId: string, documentId: string) {
  return run(
    chatbotId,
    () => documents.deleteDocument(chatbotId, documentId),
    "delete",
  );
}

/** Indexes a failed document again. */
export async function retryDocument(chatbotId: string, documentId: string) {
  return run(
    chatbotId,
    () => documents.retryDocument(chatbotId, documentId),
    "retry",
  );
}

/** Scrapes one page again: its content is replaced, so it is QUEUED again. */
export async function rescrapePage(chatbotId: string, documentId: string) {
  return run(
    chatbotId,
    () => documents.refreshDocument(chatbotId, documentId),
    "scrape again",
  );
}

// Importing web pages: start the job, watch it, then import its pages -------

export type CrawlJobResult = { job?: CrawlJob; errorCode?: string };

/** Starts scraping 1 to 10 addresses. One link is one page. */
export async function startLinkImport(
  chatbotId: string,
  urls: string[],
): Promise<CrawlJobResult> {
  try {
    const job = await documents.startCrawlJob(chatbotId, urls);
    return { job };
  } catch (error) {
    return { errorCode: errorCodeOf(error, "start web import") };
  }
}

/** How the job is going. The dialog asks again until it is READY or FAILED. */
export async function getLinkImport(
  chatbotId: string,
  crawlJobId: string,
): Promise<CrawlJobResult> {
  try {
    const job = await documents.getCrawlJob(chatbotId, crawlJobId);
    return { job };
  } catch (error) {
    return { errorCode: errorCodeOf(error, "read web import") };
  }
}

export type ImportPagesActionResult = {
  result?: ImportPagesResult;
  errorCode?: string;
};

/** Adds the scraped pages the owner kept to the knowledge base. */
export async function importCrawledPages(
  chatbotId: string,
  crawlJobId: string,
  pageIds: string[],
): Promise<ImportPagesActionResult> {
  try {
    const result = await documents.importCrawlJobPages(chatbotId, crawlJobId, pageIds);
    await revalidateDocuments(chatbotId);
    return { result };
  } catch (error) {
    return { errorCode: errorCodeOf(error, "import pages") };
  }
}
