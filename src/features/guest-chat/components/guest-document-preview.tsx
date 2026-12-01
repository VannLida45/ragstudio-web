"use client";

import { ArrowUpRight, FileText, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilePreview } from "@/components/ui/file-preview";
import { GUEST_DOCUMENT_VIEWER } from "@/constants/guest-chat";
import { ResizeHandle, useResizableWidth } from "@/components/ui/resize-handle";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DocumentPreviewPane } from "@/features/knowledge-base/components/document-preview";
import {
  showsInPage,
  sourceAddress,
  sourceBadge,
  sourceFileAddress,
  sourceLocation,
} from "../sources";
import { DocumentTypeBadge } from "@/features/knowledge-base/components/document-type-badge";
import type { GuestSource } from "@/types/guest-chat";
import type { KnowledgeSource } from "@/types/knowledge-base";

const MIN_WIDTH = 420;
const MAX_WIDTH = 1200;
const START_WIDTH = 820;

/**
 * A guest source as the preview pane reads it. The pane picks the sample file
 * by type and prints the name on each page; nothing else of the owner's
 * document record is shown to a guest.
 */
function asDocument(source: GuestSource): KnowledgeSource {
  const address = source.location?.sourceUrl ?? sourceAddress(source);
  return {
    id: source.documentId ?? source.documentName,
    kind: address ? "URL" : "FILE",
    name: source.documentName,
    typeLabel: sourceBadge(source),
    // A scraped page keeps its own address, which the preview can open.
    sourceUrl: address,
    sizeBytes: null,
    status: "READY",
    failureReason: null,
    chunks: 0,
    uploadedAt: "",
    lastIndexedAt: null,
  };
}

/**
 * Reads a cited document without leaving the chat. It shows the same pages as
 * the owner's knowledge base preview, with a header a guest should see: the
 * document, the page the answer came from, and nothing about the owner.
 */
export function GuestDocumentPreview({
  source,
  citation,
  viewerBasePath,
  onClose,
}: {
  /** The document being read, or null when the preview is closed. */
  source: GuestSource | null;
  /** `/c/<slug>/d`: where our route serves a cited file. */
  viewerBasePath: string;
  /** 1-based citation the reader opened it from. */
  citation: number | null;
  onClose: () => void;
}) {
  const resize = useResizableWidth({
    initial: START_WIDTH,
    min: MIN_WIDTH,
    max: MAX_WIDTH,
  });

  // A scraped page keeps its own public address. An uploaded file is served
  // by our own route, which needs the citation's documentId.
  const pageAddress = source
    ? (source.location?.sourceUrl ?? sourceAddress(source))
    : null;
  const fileAddress = source ? sourceFileAddress(viewerBasePath, source) : null;
  const openAddress = pageAddress ?? fileAddress;

  return (
    <Sheet open={source !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        // The width is dragged, so it must beat the Sheet's own sm:max-w-sm.
        style={{ width: resize.width, maxWidth: "100vw" }}
        className="bg-card border-line flex w-full flex-row gap-0 overflow-hidden p-0"
      >
        <ResizeHandle label="Resize document preview" {...resize} />

        {source && (
          <div
            key={source.documentId ?? source.documentName}
            className="flex min-w-0 flex-1 flex-col"
          >
            <header className="flex items-center gap-4 px-6 py-5">
              <DocumentTypeBadge label={sourceBadge(source)} />
              <div className="min-w-0 flex-1">
                <SheetTitle className="text-s1 text-ink truncate">
                  {source.documentName}
                </SheetTitle>
                <p className="text-c1 text-ink-secondary mt-1">
                  {citation === null
                    ? sourceLocation(source)
                    : `Citation (${citation})${
                        sourceLocation(source)
                          ? ` · ${sourceLocation(source)}`
                          : ""
                      }`}
                </p>
              </div>
              {/* A scraped page is read in the frame below, so the button
                  that leaves for the real site sits here, out of the way. */}
              {openAddress && (
                <Button
                  asChild
                  className="rounded-pill h-11 shrink-0 px-5"
                >
                  <a href={openAddress} target="_blank" rel="noopener noreferrer">
                    {pageAddress
                      ? GUEST_DOCUMENT_VIEWER.openPage
                      : GUEST_DOCUMENT_VIEWER.openFile}
                    <ArrowUpRight aria-hidden className="size-4" />
                    <span className="sr-only">
                      {GUEST_DOCUMENT_VIEWER.opensInNewTab}
                    </span>
                  </a>
                </Button>
              )}
              <Button
                variant="outline"
                size="icon-lg"
                className="rounded-pill shrink-0"
                aria-label={GUEST_DOCUMENT_VIEWER.closePreview}
                onClick={onClose}
              >
                <XIcon className="size-5" aria-hidden />
              </Button>
            </header>

            {pageAddress ? (
              // The page itself, read without leaving the chat.
              //
              // referrerPolicy: the address of this chat is a private link, so
              // it is never sent to the site. sandbox: the page may run its own
              // scripts and open links, nothing more.
              <iframe
                src={pageAddress}
                title={source.documentName}
                className="min-h-0 w-full flex-1 border-0"
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              />
            ) : fileAddress && showsInPage(source) ? (
              // The file drawn in the panel: PDF and TXT by the browser, which
              // opens a PDF at the cited page, DOCX, Markdown and spreadsheets
              // by the libraries in FilePreview.
              <FilePreview
                src={fileAddress}
                type={sourceBadge(source)}
                name={source.documentName}
                className="border-line min-h-0 w-full flex-1 overflow-y-auto border-0 border-t"
              />
            ) : fileAddress ? (
              // A type the panel cannot draw, so it opens in a new tab.
              <div className="border-line min-h-0 flex-1 border-t p-6 text-center">
                <span className="rounded-small border-line bg-subtle mx-auto flex size-16 items-center justify-center border">
                  <FileText aria-hidden className="text-ink-secondary size-6" />
                </span>
                <h3 className="text-h5 text-ink mt-5">
                  {GUEST_DOCUMENT_VIEWER.noInlineTitle}
                </h3>
                <p className="text-p4 text-ink-secondary mx-auto mt-2 max-w-md">
                  {GUEST_DOCUMENT_VIEWER.noInlineText}
                </p>
              </div>
            ) : (
              // No documentId on this citation, so there is no file to fetch.
              // No facts table: status, indexing and size are the owner's
              // record and an answer carries none of them.
              <DocumentPreviewPane doc={asDocument(source)} facts={false} />
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
