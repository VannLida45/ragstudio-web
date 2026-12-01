"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SourceCard, SourcesPanel } from "@/components/ui/sources-panel";
import {
  DocumentTypeBadge,
  documentCardTone,
} from "@/features/knowledge-base/components/document-type-badge";
import type { SourceVisibility } from "@/constants/guest-chat";
import type { GuestChannel, GuestSource } from "@/types/guest-chat";
import {
  canOpenSources,
  sourceAddress,
  sourceBadge,
  sourceFileAddress,
  sourceLocation,
} from "../sources";

type GuestSourcesPanelProps = {
  sources: GuestSource[];
  visibility: SourceVisibility;
  channel: GuestChannel;
  /** Base path of the built-in document viewer, e.g. "/c/kshrd/d". */
  viewerBasePath: string;
  /** 1-based citation to highlight. The top source is highlighted by default. */
  activeCitation: number | null;
  /** Hides the panel. */
  onClose: () => void;
  /**
   * Opens the document in the preview beside the chat. The widget runs in an
   * iframe and opens a browser tab instead, so it leaves this unset.
   */
  onOpenDocument?: (source: GuestSource, citation: number) => void;
  /** Spacing around the panel; the public link sets its own. */
  className?: string;
  /** False: a fixed width and no drag handle (the Playground). */
  resizable?: boolean;
};

const DESCRIPTION: Record<SourceVisibility, string> = {
  FULL_DOCUMENT:
    "The documents this answer was built from. Open any of them to check.",
  NAME_ONLY:
    "The documents this answer was built from. This chatbot shares names and locations only — the documents can't be opened here.",
  HIDDEN: "",
};

/** The knowledge base's badge names: a scraped page is "URL", an unknown file "TXT". */
function typeLabel(badge: string): string {
  if (badge === "WEB") return "URL";
  if (badge === "DOC") return "TXT";
  return badge;
}

/** Right panel listing the documents behind one answer. */
export function GuestSourcesPanel({
  sources,
  visibility,
  channel,
  viewerBasePath,
  activeCitation,
  onClose,
  onOpenDocument,
  className = "my-6 me-6",
  resizable = true,
}: GuestSourcesPanelProps) {
  // The same rule the view used to decide whether to pass an "open" handler
  // at all, so the control and the handler never disagree.
  const canOpen = canOpenSources(visibility);

  return (
    <SourcesPanel
      label="Sources"
      title="Sources"
      // "Full document": how many sources this answer used. "Name only"
      // counts documents, because that is all the chatbot shares of them.
      badge={
        canOpen
          ? `${sources.length} used`
          : `${sources.length} ${sources.length === 1 ? "document" : "documents"}`
      }
      description={DESCRIPTION[visibility]}
      onClose={onClose}
      // Full height beside the chat, not hugging its content: that is what
      // lets the list inside scroll on its own while the answer scrolls.
      className={className}
      resizable={resizable}
    >
      {sources.map((source) => {
        // On the public link the document opens beside the chat. That needs
        // no documentId: the preview shows what the answer came with, and
        // for a scraped page its address as well.
        const openBeside = onOpenDocument
          ? () => onOpenDocument(source, source.markerNo)
          : undefined;

        // In the widget there is no room for a slide-over, so a source opens
        // in a new browser tab, which needs a real address: our route that
        // serves an uploaded file, the page a scraped source came from, or
        // that address read out of its label.
        const address =
          sourceFileAddress(viewerBasePath, source) ??
          source.location?.sourceUrl ??
          sourceAddress(source);

        return (
          <SourceCard
            key={`${source.markerNo}-${source.documentId ?? source.locationLabel}`}
            index={source.markerNo}
            title={source.documentName}
            // NO-API: waiting for a match score on a source
            // (POST /public/chat/{publicToken}/messages -> sources[].score).
            // Until then this line is the location only, with no "96% match".
            // No line under the name: the location shows on hover only.
            hint={sourceLocation(source) || undefined}
            tone={documentCardTone(typeLabel(sourceBadge(source)))}
            // No passage: the card names the document and where in it; Open
            // shows the real thing (the raw passage read badly, e.g. **bold**).
            icon={
              <DocumentTypeBadge
                label={typeLabel(sourceBadge(source))}
                className="size-8"
              />
            }
            active={(activeCitation ?? 1) === source.markerNo}
            // The whole card opens it, the same way the Open control does: in
            // the viewer beside the chat, or a new tab in the widget.
            onOpen={
              !canOpen
                ? undefined
                : channel !== "WIDGET" && openBeside
                  ? openBeside
                  : address
                    ? () =>
                        window.open(address, "_blank", "noopener,noreferrer")
                    : undefined
            }
            action={
              canOpen && (openBeside || address) ? (
                <OpenLink
                  channel={channel}
                  href={address}
                  documentName={source.documentName}
                  onOpen={openBeside}
                />
              ) : undefined
            }
          />
        );
      })}
    </SourcesPanel>
  );
}

/**
 * Public link reads the document beside the chat.
 * The widget runs in an iframe, so it opens a new browser tab instead.
 */
function OpenLink({
  channel,
  href,
  documentName,
  onOpen,
}: {
  channel: GuestChannel;
  /** Where it opens in a new tab. Null when the source has no address. */
  href: string | null;
  documentName: string;
  /** Set on the public link: the document opens beside the chat. */
  onOpen?: () => void;
}) {
  const className =
    "text-c2 text-ink inline-flex shrink-0 items-center gap-1 hover:underline";
  const label = (
    <>
      Open
      <ArrowUpRight aria-hidden className="size-3.5" />
      <span className="sr-only">{documentName}</span>
    </>
  );

  if (channel === "WIDGET") {
    if (!href) return null;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {label}
      </a>
    );
  }
  // The public link reads it beside the chat, which works for every source.
  if (onOpen) {
    return (
      <button type="button" onClick={onOpen} className={className}>
        {label}
      </button>
    );
  }
  // Nothing left but the page's own address, when it has one.
  if (!href) return null;
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {label}
    </Link>
  );
}
