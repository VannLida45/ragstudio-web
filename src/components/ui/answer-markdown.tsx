// An AI answer drawn as Markdown (bold, lists, tables, links, code), with the
// citation chips kept in their place inside the text.

import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AnswerPart } from "@/lib/citations";
import { remarkBreakTags } from "@/lib/markdown-breaks";
import { cn } from "@/lib/utils";

/** The link address a citation marker becomes, e.g. "#cite-2". */
const CITE_PREFIX = "#cite-";

/**
 * The answer as Markdown, with each citation as a link to "#cite-<n>". The
 * link is drawn as a chip below, so a citation inside bold text, a list or a
 * table stays where the answer put it.
 */
export function toAnswerMarkdown(parts: AnswerPart[]) {
  return parts
    .map((part) =>
      "text" in part
        ? part.text
        : `[${part.citation}](${CITE_PREFIX}${part.citation})`,
    )
    .join("");
}

type AnswerMarkdownProps = {
  /** The answer, split into text and citations (see splitCitations). */
  parts: AnswerPart[];
  /** Draws one citation chip. Return null to leave the citation out. */
  renderCitation: (citation: number) => ReactNode;
  className?: string;
};

export function AnswerMarkdown({
  parts,
  renderCitation,
  className,
}: AnswerMarkdownProps) {
  return (
    <div className={cn("markdown-body markdown-answer", className)}>
      <ReactMarkdown
        // singleTilde off: "2023~2024" is a range, not strikethrough (only
        // "~~text~~" strikes). <br> in a table cell is a line break.
        remarkPlugins={[[remarkGfm, { singleTilde: false }], remarkBreakTags]}
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith(CITE_PREFIX)) {
              return (
                <>{renderCitation(Number(href.slice(CITE_PREFIX.length)))}</>
              );
            }
            // A link the answer wrote opens in a new tab, so the chat stays open.
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {toAnswerMarkdown(parts)}
      </ReactMarkdown>
    </div>
  );
}
