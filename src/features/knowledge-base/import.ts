"use client";

// Importing web pages: start the scrape, wait for it, then add the pages
// that came back. One link is one page; nothing else on the site is read.

import {
  getLinkImport,
  importCrawledPages,
  startLinkImport,
} from "@/actions/document.action";

/** How often to ask whether the scrape has finished, and for how long. */
const POLL_MS = 1_500;
const POLL_LIMIT_MS = 90_000;

export type LinkImportResult = {
  /** Pages added to the knowledge base. */
  imported: number;
  /** Pages the scrape could not read, plus ones that were already there. */
  failed: number;
  /** Set when the import could not run at all. */
  errorCode?: string;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Scrapes the addresses and adds every page that came back. */
export async function importLinks(
  chatbotId: string,
  urls: string[],
): Promise<LinkImportResult> {
  const started = await startLinkImport(chatbotId, urls);
  if (!started.job) {
    return { imported: 0, failed: urls.length, errorCode: started.errorCode };
  }

  let job = started.job;
  const deadline = Date.now() + POLL_LIMIT_MS;
  while (job.status === "QUEUED" || job.status === "CRAWLING") {
    if (Date.now() > deadline) {
      return { imported: 0, failed: urls.length, errorCode: "SCRAPE_TIMEOUT" };
    }
    await wait(POLL_MS);
    const next = await getLinkImport(chatbotId, job.id);
    if (!next.job) {
      return { imported: 0, failed: urls.length, errorCode: next.errorCode };
    }
    job = next.job;
  }

  // A job that failed before reading anything comes back with no pages, so
  // never read the list without a default: a crash here used to replace the
  // whole screen with the error page.
  const pages = job.pages ?? [];
  const fetched = pages.filter((page) => page.status === "FETCHED");
  if (fetched.length === 0) {
    return {
      imported: 0,
      failed: pages.length || urls.length,
      errorCode: job.status === "FAILED" ? "SCRAPE_FAILED" : undefined,
    };
  }

  const outcome = await importCrawledPages(
    chatbotId,
    job.id,
    fetched.map((page) => page.id),
  );
  if (!outcome.result) {
    return { imported: 0, failed: urls.length, errorCode: outcome.errorCode };
  }

  // Same again: the API may answer with no list at all.
  const imported = (outcome.result.results ?? []).filter(
    (result) => result.outcome === "IMPORTED",
  ).length;

  return { imported, failed: urls.length - imported };
}
