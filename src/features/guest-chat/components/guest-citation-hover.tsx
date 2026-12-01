"use client";

import { useState } from "react";
import Link from "next/link";
import { Citation } from "@/components/ui/citation";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import type { SourceVisibility } from "@/constants/guest-chat";
import {
  sourceAddress,
  sourceBadge,
  sourceFileAddress,
  sourceLocation,
} from "../sources";
import type { GuestChannel, GuestSource } from "@/types/guest-chat";
import { popupThemeStyle } from "@/features/guest-chat/theme";

type GuestCitationHoverProps = {
  n: number;
  source: GuestSource;
  /** Base path of the built-in document viewer, e.g. "/c/kshrd/d". */
  viewerBasePath: string;
  visibility: SourceVisibility;
  channel: GuestChannel;
  /** The owner's color for this link or widget. Not set: the app's own colors. */
  themeColor: string | undefined;
  /** True while this source is highlighted in the sources panel. */
  active: boolean;
  /** Clicking the chip reads the document, or opens the sources panel. */
  onOpen: () => void;
  /**
   * Reads the document beside the chat. Set on the public link only: the
   * widget is in an iframe, so there it keeps opening a browser tab.
   */
  onOpenDocument?: () => void;
  /** True while a document is open: the card must not float over it. */
  hoverDisabled?: boolean;
};

/**
 * Citation chip inside an answer. Hovering (or focusing) it shows which
 * document the sentence came from. When the chatbot shares its documents,
 * that source is a link to the document.
 */
export function GuestCitationHover({
  n,
  source,
  viewerBasePath,
  visibility,
  channel,
  themeColor,
  active,
  onOpen,
  onOpenDocument,
  hoverDisabled = false,
}: GuestCitationHoverProps) {
  // Name only: the chatbot shares names and locations, and the document
  // cannot be opened.
  const canOpen = visibility === "FULL_DOCUMENT";
  // Opening a document puts a modal over the page, which swallows the
  // pointer-leave that would close this card. Holding it shut while the
  // document is open is the only thing the pointer cannot undo.
  const [open, setOpen] = useState(false);

  // On the public link the document opens beside the chat, which works for
  // every source. In the widget it must be a new tab, so it needs a real
  // address: our route that serves an uploaded file, or the scraped page.
  const href =
    sourceFileAddress(viewerBasePath, source) ??
    source.location?.sourceUrl ??
    sourceAddress(source);

  const content = (
    <>
      <span className="bg-inverse text-on-inverse text-c2 rounded-tag flex size-7 shrink-0 items-center justify-center font-mono">
        {n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="rounded-xs bg-muted text-c3 text-ink-secondary shrink-0 px-1.5 py-0.5 font-mono uppercase">
            {sourceBadge(source)}
          </span>
          <span className="text-c2 text-ink truncate">
            {source.documentName}
          </span>
        </span>
        <span className="text-c1 text-ink-secondary mt-1 block truncate">
          {sourceLocation(source)}
        </span>
        {source.snippet && (
          <span className="text-c1 text-ink-body mt-1 line-clamp-3 block">
            {source.snippet}
          </span>
        )}
      </span>
    </>
  );

  return (
    <HoverCard
      open={open && !hoverDisabled}
      onOpenChange={setOpen}
      openDelay={120}
      closeDelay={80}
    >
      <HoverCardTrigger asChild>
        {/* A span, so the chip keeps its own button for the click. */}
        <span className="inline-flex cursor-help align-middle">
          <Citation n={n} active={active} onClick={onOpen} />
        </span>
      </HoverCardTrigger>

      <HoverCardContent className="p-2" style={popupThemeStyle(themeColor)}>
        {canOpen && (onOpenDocument || href) ? (
          <SourceLink channel={channel} href={href} onOpen={onOpenDocument}>
            {content}
          </SourceLink>
        ) : (
          <div className={ROW_CLASS}>{content}</div>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}

const ROW_CLASS = "rounded-small flex items-center gap-3 p-2";

/**
 * Public link opens the built-in Document Viewer in the same tab.
 * The widget runs in an iframe, so it opens a new browser tab instead.
 */
function SourceLink({
  channel,
  href,
  onOpen,
  children,
}: {
  channel: GuestChannel;
  /** Where it opens in a new tab. Null when the source has no address. */
  href: string | null;
  /** Set on the public link: the document opens beside the chat. */
  onOpen?: () => void;
  children: React.ReactNode;
}) {
  const className = `${ROW_CLASS} hover:bg-subtle transition-colors`;

  if (channel === "WIDGET") {
    if (!href) return null;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }

  // The card opens the same preview as the chip, so hovering and clicking
  // never lead to two different places.
  if (onOpen) {
    return (
      <button type="button" onClick={onOpen} className={`${className} w-full text-left`}>
        {children}
      </button>
    );
  }

  if (!href) return null;
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </Link>
  );
}
