"use client";

import { useState } from "react";
import { Check, Copy, FileText } from "lucide-react";

// The pieces under an answer, the same on the Playground, the public link and
// the widget: one row of small icon buttons, ending with the sources chip.

/**
 * "4 sources" as a small chip at the end of the icon row; pressed while the
 * panel is open. Only rendered when there are sources.
 */
export function SourcesToggle({
  count,
  open,
  onToggle,
  showLabel,
  hideLabel,
}: {
  count: number;
  open: boolean;
  onToggle: () => void;
  /** e.g. "4 sources". */
  showLabel: string;
  hideLabel: string;
}) {
  if (count === 0) return null;
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={`text-c2 rounded-pill ml-1 inline-flex h-7 items-center gap-1.5 border px-2.5 transition-colors ${
        open
          ? "border-ink bg-inverse text-on-inverse"
          : "border-line text-ink-secondary hover:border-accent hover:text-ink"
      }`}
    >
      <FileText aria-hidden className="size-3.5" />
      {open ? hideLabel : showLabel}
    </button>
  );
}

/** The copy icon of the row under an answer. */
export function CopyAnswerButton({
  text,
  label,
}: {
  text: string;
  /** Read by screen readers, e.g. "Copy answer". */
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text can still be selected */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={label}
      className="text-ink-muted hover:text-ink flex size-7 items-center justify-center transition-colors"
    >
      {copied ? (
        <Check aria-hidden className="size-4" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
    </button>
  );
}

/** Under an answer the person stopped: the text above is all that came. */
export function StoppedNote({ label }: { label: string }) {
  return <p className="text-c1 text-ink-muted italic">{label}</p>;
}
