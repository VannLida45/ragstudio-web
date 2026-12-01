"use client";

import { intlLocale } from "@/i18n/locales";
import { ArrowUpRight, FileText, Globe, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/status-pill";
import {
  DOCUMENT_STATUS_TONE,
  KNOWLEDGE_BASE_COPY,
} from "@/constants/knowledge-base";
import { useLocale, useTranslations } from "@/i18n/client";
import type { DocumentStatus, KnowledgeSource } from "@/types/knowledge-base";
import { formatDocumentDate, formatFileSize } from "../format";
import { canPreviewInPage, FilePreview } from "@/components/ui/file-preview";
import { DocumentTypeBadge, documentBadge } from "./document-type-badge";

/**
 * Every text the pane shows. The owner's screen passes translated text. A
 * guest page has no translations, so the pane has English defaults.
 */
export type PreviewPaneLabels = {
  webPage: string;
  pageAddress: string;
  openPage: string;
  openPageHint: string;
  pageMissing: string;
  openFile: string;
  opensNewTab: string;
  noInlineTitle: string;
  noInlineText: string;
  unavailableTitle: string;
  unavailableText: string;
  factStatus: string;
  factIndexing: string;
  factType: string;
  factSize: string;
  factFailed: string;
  notIndexed: string;
  indexed: (chunks: number) => string;
  status: (status: DocumentStatus) => string;
};

const DEFAULT_LABELS: PreviewPaneLabels = {
  webPage: KNOWLEDGE_BASE_COPY.webPage,
  pageAddress: KNOWLEDGE_BASE_COPY.previewPageAddress,
  openPage: KNOWLEDGE_BASE_COPY.previewOpenPage,
  openPageHint: KNOWLEDGE_BASE_COPY.previewOpenPageHint,
  pageMissing: KNOWLEDGE_BASE_COPY.previewPageMissing,
  openFile: KNOWLEDGE_BASE_COPY.previewOpenFile,
  opensNewTab: KNOWLEDGE_BASE_COPY.previewOpensNewTab,
  noInlineTitle: KNOWLEDGE_BASE_COPY.previewNoInlineTitle,
  noInlineText: KNOWLEDGE_BASE_COPY.previewNoInlineText,
  unavailableTitle: KNOWLEDGE_BASE_COPY.previewUnavailableTitle,
  unavailableText: KNOWLEDGE_BASE_COPY.previewUnavailableText,
  factStatus: KNOWLEDGE_BASE_COPY.previewFactStatus,
  factIndexing: KNOWLEDGE_BASE_COPY.previewFactIndexing,
  factType: KNOWLEDGE_BASE_COPY.previewFactType,
  factSize: KNOWLEDGE_BASE_COPY.previewFactSize,
  factFailed: KNOWLEDGE_BASE_COPY.previewFactFailed,
  notIndexed: KNOWLEDGE_BASE_COPY.previewNotIndexed,
  indexed: KNOWLEDGE_BASE_COPY.previewIndexed,
  status: (status) => status,
};

/**
 * Read-only preview of one document. It slides in from the right.
 *
 * A scraped page is shown with its real address, which the owner can open.
 * An uploaded file is read through our own file route (see `fileAddressOf`)
 * and drawn in the panel by FilePreview. Downloading is a second step, for
 * whoever wants the file after reading it.
 */
export function DocumentPreview({
  chatbotId,
  document,
  onClose,
}: {
  chatbotId: string;
  /** The document being read, or null when the panel is closed. */
  document: KnowledgeSource | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={document !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="bg-card border-line flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
      >
        {document && (
          <PreviewContent
            key={document.id}
            doc={document}
            fileAddress={fileAddressOf(chatbotId, document)}
            onClose={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Header, then the document itself. */
function PreviewContent({
  doc,
  fileAddress,
  onClose,
}: {
  doc: KnowledgeSource;
  fileAddress: string | null;
  onClose: () => void;
}) {
  const t = useTranslations("knowledgeBase");
  const locale = useLocale();

  // A scraped page opens at its own address, a file through our own route.
  const openAddress = doc.kind === "URL" ? doc.sourceUrl : fileAddress;

  const metaLine = [
    documentBadge(doc),
    formatFileSize(doc.sizeBytes),
    t("preview.uploaded", { date: formatDocumentDate(doc.uploadedAt, intlLocale(locale)) }),
  ].join(" · ");

  // The pane is shared with the guest pages, so it takes its text as a prop.
  const labels: PreviewPaneLabels = {
    webPage: t("webPage"),
    pageAddress: t("preview.pageAddress"),
    openPage: t("preview.openPage"),
    openPageHint: t("preview.openPageHint"),
    pageMissing: t("preview.pageMissing"),
    openFile: t("preview.openFile"),
    opensNewTab: t("preview.opensNewTab"),
    noInlineTitle: t("preview.noInlineTitle"),
    noInlineText: t("preview.noInlineText"),
    unavailableTitle: t("preview.unavailableTitle"),
    unavailableText: t("preview.unavailableText"),
    factStatus: t("preview.factStatus"),
    factIndexing: t("preview.factIndexing"),
    factType: t("preview.factType"),
    factSize: t("preview.factSize"),
    factFailed: t("preview.factFailed"),
    notIndexed: t("preview.notIndexed"),
    indexed: (chunks) => t("preview.indexed", { count: chunks }),
    status: (status) => t(`status.${status}`),
  };

  return (
    <>
      <header className="flex items-center gap-4 px-6 py-5">
        <DocumentTypeBadge label={documentBadge(doc)} />
        <div className="min-w-0 flex-1">
          <SheetTitle className="text-s1 text-ink truncate">
            {doc.name}
          </SheetTitle>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <p className="text-c1 text-ink-secondary">{metaLine}</p>
            <StatusPill
              tone={DOCUMENT_STATUS_TONE[doc.status]}
              className="text-c3 min-w-0 px-3 tracking-wider"
            >
              {t(`status.${doc.status}`)}
            </StatusPill>
          </div>
        </div>
        {openAddress && (
          <Button asChild className="rounded-pill h-11 shrink-0 px-5">
            <a href={openAddress} target="_blank" rel="noopener noreferrer">
              {doc.kind === "URL"
                ? t("preview.openPage")
                : t("preview.openDocument")}
              <ArrowUpRight aria-hidden className="size-4" />
              <span className="sr-only">{t("preview.opensNewTab")}</span>
            </a>
          </Button>
        )}
        <Button
          variant="outline"
          size="icon-lg"
          className="rounded-pill shrink-0"
          aria-label={t("preview.close")}
          onClick={onClose}
        >
          <XIcon className="size-5" aria-hidden />
        </Button>
      </header>

      <DocumentPreviewPane doc={doc} fileAddress={fileAddress} labels={labels} />
    </>
  );
}

/**
 * The document itself, without the owner's header. The guest document
 * preview reuses this, so both read a document the same way.
 */
export function DocumentPreviewPane({
  doc,
  fileAddress = null,
  facts = true,
  labels = DEFAULT_LABELS,
}: {
  doc: KnowledgeSource;
  /**
   * Our own address of an uploaded file, or null when there is none to
   * read (the panel then says the preview is not available).
   */
  fileAddress?: string | null;
  /**
   * The small table of status, indexing, type and size. It is the owner's
   * record of the document, so a guest reading a cited source leaves it out:
   * an answer carries none of those numbers.
   */
  facts?: boolean;
  /** Translated text. Without it the pane is in English. */
  labels?: PreviewPaneLabels;
}) {
  // A scraped page is read at its own address, which is how a guest reads a
  // cited source. referrerPolicy: our address is not handed to the site.
  // sandbox: the page may run its own scripts and open links, nothing more.
  if (doc.kind === "URL" && doc.sourceUrl) {
    return (
      <iframe
        src={doc.sourceUrl}
        title={doc.name}
        className="border-line min-h-0 w-full flex-1 border-0 border-t"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      />
    );
  }

  // The file itself, drawn in the panel: PDF and TXT by the browser, DOCX and
  // Markdown by the libraries in FilePreview. Reading comes first here, and
  // "Open document" stays in the header for whoever wants the file.
  if (doc.kind === "FILE" && fileAddress && canPreviewInPage(doc.typeLabel)) {
    return (
      <FilePreview
        src={fileAddress}
        type={doc.typeLabel}
        name={doc.name}
        className="border-line min-h-0 w-full flex-1 overflow-y-auto border-0 border-t"
      />
    );
  }

  return (
    <div className="border-line min-h-0 flex-1 overflow-y-auto border-t p-6">
      {doc.kind === "URL" ? (
        <WebPagePreview doc={doc} facts={facts} labels={labels} />
      ) : (
        <FilePreviewUnavailable
          doc={doc}
          fileAddress={fileAddress}
          facts={facts}
          labels={labels}
        />
      )}
    </div>
  );
}

/**
 * Our route that serves one uploaded file (it asks the Gateway's
 * `source-url` and passes the file on). Null for a scraped page.
 */
function fileAddressOf(chatbotId: string, doc: KnowledgeSource): string | null {
  if (doc.kind !== "FILE") return null;
  const type = encodeURIComponent(doc.typeLabel.toUpperCase());
  return `/chatbots/${encodeURIComponent(chatbotId)}/knowledge-base/files/${encodeURIComponent(doc.id)}?type=${type}`;
}

/** One line of the small facts table under both states. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-c1 text-ink-secondary shrink-0">{label}</dt>
      <dd className="text-c1 text-ink-body min-w-0 text-right break-words">
        {value}
      </dd>
    </div>
  );
}

/** What is known about a document, whichever state it is in. */
function Facts({
  doc,
  labels,
}: {
  doc: KnowledgeSource;
  labels: PreviewPaneLabels;
}) {
  return (
    <dl className="rounded-small border-line mx-auto mt-6 max-w-md space-y-2 border p-4 text-left">
      <Fact label={labels.factStatus} value={labels.status(doc.status)} />
      <Fact
        label={labels.factIndexing}
        value={doc.chunks > 0 ? labels.indexed(doc.chunks) : labels.notIndexed}
      />
      <Fact
        label={labels.factType}
        value={doc.kind === "URL" ? labels.webPage : doc.typeLabel}
      />
      <Fact label={labels.factSize} value={formatFileSize(doc.sizeBytes)} />
      {doc.status === "FAILED" && doc.failureReason && (
        <Fact label={labels.factFailed} value={doc.failureReason} />
      )}
    </dl>
  );
}

/**
 * A scraped page: its real address, and a link that opens it.
 *
 * CLAUDE.md: a source opens in a new browser tab outside the public link, so
 * the knowledge base is not lost.
 */
function WebPagePreview({
  doc,
  facts,
  labels,
}: {
  doc: KnowledgeSource;
  facts: boolean;
  labels: PreviewPaneLabels;
}) {
  // A page imported before the API sent its address has nothing to open.
  const address = doc.sourceUrl;

  return (
    <div className="text-center">
      <span className="rounded-small border-line bg-subtle mx-auto flex size-16 items-center justify-center border">
        <Globe aria-hidden className="text-ink-secondary size-6" />
      </span>
      <h3 className="text-h5 text-ink mt-5">{labels.webPage}</h3>

      {address ? (
        <>
          <p className="text-c1 text-ink-secondary mt-2">
            {labels.pageAddress}
          </p>
          <p className="text-p4 text-ink-body mx-auto mt-1 max-w-md break-words">
            {address}
          </p>
          <Button asChild className="rounded-pill mt-5 h-11 px-5">
            <a href={address} target="_blank" rel="noopener noreferrer">
              {labels.openPage}
              <ArrowUpRight aria-hidden className="size-4" />
              <span className="sr-only">{labels.opensNewTab}</span>
            </a>
          </Button>
          <p className="text-c1 text-ink-muted mt-3">
            {labels.openPageHint}
          </p>
        </>
      ) : (
        <p className="text-p4 text-ink-secondary mx-auto mt-2 max-w-md">
          {labels.pageMissing}
        </p>
      )}

      {facts && <Facts doc={doc} labels={labels} />}
    </div>
  );
}

/**
 * An uploaded file the panel cannot show itself.
 *
 * DOCX and XLSX: the browser has no viewer for them, so an "Open file" button
 * opens our file route in a new tab. With no file address at all, the panel
 * says plainly that it cannot be opened, rather than showing sample content
 * that is not this document.
 */
function FilePreviewUnavailable({
  doc,
  fileAddress,
  facts,
  labels,
}: {
  doc: KnowledgeSource;
  fileAddress: string | null;
  facts: boolean;
  labels: PreviewPaneLabels;
}) {
  if (fileAddress) {
    return (
      <div className="text-center">
        <span className="rounded-small border-line bg-subtle mx-auto flex size-16 items-center justify-center border">
          <FileText aria-hidden className="text-ink-secondary size-6" />
        </span>
        <h3 className="text-h5 text-ink mt-5">
          {labels.noInlineTitle}
        </h3>
        <p className="text-p4 text-ink-secondary mx-auto mt-2 max-w-md">
          {labels.noInlineText}
        </p>
        <Button asChild className="rounded-pill mt-5 h-11 px-5">
          <a href={fileAddress} target="_blank" rel="noopener noreferrer">
            {labels.openFile}
            <ArrowUpRight aria-hidden className="size-4" />
            <span className="sr-only">{labels.opensNewTab}</span>
          </a>
        </Button>

        {facts && <Facts doc={doc} labels={labels} />}
      </div>
    );
  }

  return (
    <div className="text-center">
      <span className="rounded-small border-line bg-subtle mx-auto flex size-16 items-center justify-center border">
        <FileText aria-hidden className="text-ink-secondary size-6" />
      </span>
      <h3 className="text-h5 text-ink mt-5">
        {labels.unavailableTitle}
      </h3>
      <p className="text-p4 text-ink-secondary mx-auto mt-2 max-w-md">
        {labels.unavailableText}
      </p>

      {facts && <Facts doc={doc} labels={labels} />}
    </div>
  );
}
