"use client";

import { useEffect, useRef } from "react";
import { XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResizeHandle, useResizableWidth } from "@/components/ui/resize-handle";
import { cn } from "@/lib/utils";

const MIN_WIDTH = 280;
const MAX_WIDTH = 640;
const START_WIDTH = 400;

type SourcesPanelProps = {
  /** Read by screen readers, e.g. "Sources" or "Retrieved sources". */
  label: string;
  title: string;
  /** Short count beside the title, e.g. "4 used" or "3 passages". */
  badge: string;
  /** One line saying where the list comes from. */
  description?: string;
  onClose: () => void;
  /** The <SourceCard> list. */
  children: React.ReactNode;
  className?: string;
  /** False: a fixed width, no drag handle (the Playground). */
  resizable?: boolean;
};

/**
 * Panel listing the documents behind one answer. The reader can drag its left
 * edge to make it wider (unless `resizable` is false), and close it with the button in the header.
 * It knows nothing about chatbots: the caller fills the cards.
 */
export function SourcesPanel({
  label,
  title,
  badge,
  description,
  onClose,
  children,
  className,
  resizable = true,
}: SourcesPanelProps) {
  const resize = useResizableWidth({
    initial: START_WIDTH,
    min: MIN_WIDTH,
    max: MAX_WIDTH,
  });

  return (
    <div className={cn("motion-panel-in flex min-h-0 shrink-0", className)}>
      {resizable && (
        <ResizeHandle label={`Resize ${label.toLowerCase()}`} {...resize} />
      )}

      <aside
        aria-label={label}
        style={{ width: resizable ? resize.width : START_WIDTH }}
        className="rounded-card-sm border-line bg-card flex min-h-0 flex-col overflow-hidden border"
      >
        <div className="p-5 pb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-s1">{title}</h2>
            <Badge>{badge}</Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Close ${label.toLowerCase()}`}
              onClick={onClose}
              className="text-ink-secondary hover:text-ink ml-auto shrink-0"
            >
              <XIcon className="size-4" aria-hidden />
            </Button>
          </div>
          {description && (
            <p className="text-c1 text-ink-secondary mt-2">{description}</p>
          )}
        </div>

        <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-5">
          {children}
        </ol>
      </aside>
    </div>
  );
}

type SourceCardProps = {
  /** 1-based number, matching the citation chip in the answer. */
  index: number;
  title: string;
  /** Line under the title, e.g. "Page 4 · Chunk 12". Left out: no line. */
  meta?: string;
  /** Shown on hover over the card, e.g. where in the document. */
  hint?: string;
  /**
   * Colours of the card, e.g. a light tint of its file type: `base` always,
   * `active` instead while its citation is the one being read.
   */
  tone?: { base: string; active: string };
  /** The matched text, when the chatbot shares it. */
  passage?: string;
  /**
   * How the passage is shown: "box" sets it apart in its own grey box,
   * "plain" reads it as part of the card. Default "box".
   */
  passageStyle?: "box" | "plain";
  /** Sits right of the title, e.g. a match percentage. */
  badge?: React.ReactNode;
  /** Sits right of the badge, e.g. the "Open" control. */
  action?: React.ReactNode;
  /** Highlighted because the reader came from this citation. */
  active?: boolean;
  /** The file type's coloured badge, left of the name and location. */
  icon?: React.ReactNode;
  /** Set: the whole card opens the document (click, Enter or Space). */
  onOpen?: () => void;
};

/** One document in the panel. */
export function SourceCard({
  index,
  title,
  meta,
  passage,
  passageStyle = "box",
  badge,
  action,
  active = false,
  icon,
  hint,
  tone,
  onOpen,
}: SourceCardProps) {
  const card = useRef<HTMLLIElement>(null);

  // Brings the card into view when the reader clicks its citation, so a long
  // list does not have to be scrolled by hand. "nearest" means a card that is
  // already on screen does not move.
  useEffect(() => {
    if (active) card.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <li
      ref={card}
      title={hint}
      // The whole card opens the document; the "Open" control inside stays
      // for those who look for it (its own click does not open twice).
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? `Open ${title}` : undefined}
      onClick={
        onOpen
          ? (event) => {
              if ((event.target as HTMLElement).closest("a, button")) return;
              onOpen();
            }
          : undefined
      }
      onKeyDown={
        onOpen
          ? (event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      className={cn(
        "rounded-small border px-3 py-2.5 transition-colors",
        onOpen &&
          "focus-visible:ring-accent cursor-pointer hover:brightness-[0.97] focus-visible:ring-2 focus-visible:outline-none",
        tone
          ? active
            ? tone.active
            : tone.base
          : active
            ? "border-line-strong bg-accent-tint"
            : "border-line",
      )}
    >
      <div className={cn("flex gap-2.5", icon ? "items-center" : "flex-col")}>
        {icon}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="bg-inverse text-c3 text-on-inverse rounded-pill flex size-5 shrink-0 items-center justify-center">
              {index}
            </span>
            <span className="text-p4 text-ink min-w-0 truncate">{title}</span>
            {(badge || action) && (
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {badge}
                {action}
              </span>
            )}
          </div>

          {/* A web page's address has no spaces to wrap at, so it is broken
              mid-word instead of running out of the card. */}
          {meta && (
            <p
              className={cn(
                "text-c1 text-ink-secondary break-words",
                icon ? "mt-1" : "mt-2",
              )}
            >
              {meta}
            </p>
          )}
        </div>
      </div>

      {/* The passage is the document's own words. In "box" it sits apart from
          what the panel says about it; in "plain" it reads as part of the card. */}
      {passage && (
        <p
          className={cn(
            "text-ink-body mt-2 leading-5 break-words",
            passageStyle === "box"
              ? "rounded-small bg-subtle text-c1 overflow-x-auto p-3"
              : "text-p3",
          )}
        >
          {passage}
        </p>
      )}
    </li>
  );
}
