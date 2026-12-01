import { cn } from "@/lib/utils";
import type { KnowledgeSource } from "@/types/knowledge-base";

/** Tint of the small file-type badge in front of a document name. */
const typeTone: Record<string, string> = {
  PDF: "bg-danger-tint text-danger-text",
  DOCX: "bg-info-tint text-info-text",
  MD: "bg-accent-tint text-accent",
  XLSX: "bg-success-tint text-success-text",
  TXT: "bg-neutral-tint text-neutral-text",
  URL: "bg-alert-tint text-alert",
};

/**
 * A card that holds one document (a source under an answer): a very light tint
 * of its type's colour and a border of the same colour, just noticeable. The
 * card being read gets a little more of both.
 */
const cardTone: Record<string, { base: string; active: string }> = {
  PDF: {
    base: "bg-danger-tint/40 border-danger-text/20",
    active: "bg-danger-tint/80 border-danger-text/50",
  },
  DOCX: {
    base: "bg-info-tint/40 border-info-text/20",
    active: "bg-info-tint/80 border-info-text/50",
  },
  MD: {
    base: "bg-accent-tint/40 border-accent/20",
    active: "bg-accent-tint/80 border-accent/50",
  },
  XLSX: {
    base: "bg-success-tint/40 border-success-text/20",
    active: "bg-success-tint/80 border-success-text/50",
  },
  TXT: {
    base: "bg-neutral-tint/40 border-neutral-text/20",
    active: "bg-neutral-tint/80 border-neutral-text/50",
  },
  URL: {
    base: "bg-alert-tint/40 border-alert/20",
    active: "bg-alert-tint/80 border-alert/50",
  },
};

/** The card colours of a file type ("PDF", "URL"...); plain text for an unknown one. */
export function documentCardTone(label: string) {
  return cardTone[label] ?? cardTone.TXT;
}

/** "PDF" for a file, "URL" for a web page. */
export function documentBadge(doc: KnowledgeSource): string {
  return doc.kind === "URL" ? "URL" : doc.typeLabel;
}

/** Coloured square with the file type in it. */
export function DocumentTypeBadge({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "rounded-small text-c3 flex size-10 shrink-0 items-center justify-center font-mono",
        typeTone[label] ?? typeTone.TXT,
        className,
      )}
    >
      {label}
    </span>
  );
}
