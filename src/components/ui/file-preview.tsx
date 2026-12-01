"use client";

import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FILE_PREVIEW_COPY, SHEET_ROW_LIMIT } from "@/constants/file-preview";

/** The file types this can draw. Anything else is left to the caller. */
export type PreviewableType = "PDF" | "TXT" | "MD" | "DOCX" | "XLSX";

/** True when `type` is one this component can show. */
export function canPreviewInPage(type: string): type is PreviewableType {
  const upper = type.toUpperCase();
  return (
    upper === "PDF" ||
    upper === "TXT" ||
    upper === "MD" ||
    upper === "DOCX" ||
    upper === "XLSX"
  );
}

/**
 * One uploaded file, drawn in the page.
 *
 * PDF and TXT are handed to the browser, which already has a viewer for both.
 * The rest are read as bytes and drawn here, because no browser shows them:
 * a DOCX through `docx-preview`, Markdown through `react-markdown`, a
 * spreadsheet through SheetJS. Each is loaded only when such a file is
 * opened, so a reader who never opens one never downloads them.
 *
 * `src` is our own file route, which reads the file on the server and passes
 * it on, so no reader ever talks to the file store.
 */
export function FilePreview({
  src,
  type,
  name,
  className,
}: {
  src: string;
  type: string;
  name: string;
  className?: string;
}) {
  const upper = type.toUpperCase();

  // The browser's own viewer. No scripts: it is a file, not a page.
  if (upper === "PDF" || upper === "TXT") {
    return <iframe src={src} title={name} className={className} />;
  }
  if (upper === "DOCX") return <DocxPreview src={src} className={className} />;
  if (upper === "MD") return <MarkdownPreview src={src} className={className} />;
  if (upper === "XLSX") return <SheetPreview src={src} className={className} />;
  return null;
}

/** What every reader goes through: fetch the file, then draw it. */
function useFileBytes(src: string) {
  const [state, setState] = useState<{
    bytes: ArrayBuffer | null;
    failed: boolean;
  }>({ bytes: null, failed: false });

  useEffect(() => {
    let current = true;
    setState({ bytes: null, failed: false });

    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP_${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => current && setState({ bytes, failed: false }))
      .catch(() => current && setState({ bytes: null, failed: true }));

    return () => {
      current = false;
    };
  }, [src]);

  return state;
}

/** A Word file, drawn by docx-preview into a plain element. */
function DocxPreview({ src, className }: { src: string; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const { bytes, failed } = useFileBytes(src);
  const [drawFailed, setDrawFailed] = useState(false);

  useEffect(() => {
    if (!bytes || !holder.current) return;
    let current = true;
    const target = holder.current;
    setDrawFailed(false);

    // Loaded here, not at the top of the file: the library is only needed by
    // a reader who opens a Word file.
    import("docx-preview")
      .then(({ renderAsync }) =>
        renderAsync(bytes, target, undefined, {
          className: "docx",
          inWrapper: false,
          ignoreWidth: true,
          ignoreHeight: true,
          experimental: true,
        }),
      )
      .catch(() => current && setDrawFailed(true));

    return () => {
      current = false;
      target.replaceChildren();
    };
  }, [bytes]);

  if (failed || drawFailed) return <PreviewFailed className={className} />;

  return (
    <div className={className}>
      {!bytes && <PreviewLoading />}
      {/* docx-preview writes the document's own styles into this element. */}
      <div ref={holder} className="docx-host text-p3 text-ink-body" />
    </div>
  );
}

/** A Markdown file, drawn by react-markdown rather than shown as raw text. */
function MarkdownPreview({ src, className }: { src: string; className?: string }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [parts, setParts] = useState<null | {
    Markdown: typeof import("react-markdown").default;
    gfm: typeof import("remark-gfm").default;
  }>(null);

  useEffect(() => {
    let current = true;
    setText(null);
    setFailed(false);

    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP_${response.status}`);
        return response.text();
      })
      .then((body) => current && setText(body))
      .catch(() => current && setFailed(true));

    // GitHub-flavoured Markdown as well as the core syntax: without it a
    // table is drawn as rows of pipes and a task list as raw brackets, which
    // is not a clean document.
    Promise.all([import("react-markdown"), import("remark-gfm")])
      .then(([markdown, gfm]) => {
        if (current) setParts({ Markdown: markdown.default, gfm: gfm.default });
      })
      .catch(() => current && setFailed(true));

    return () => {
      current = false;
    };
  }, [src]);

  if (failed) return <PreviewFailed className={className} />;

  return (
    <div className={className}>
      {text === null || !parts ? (
        <PreviewLoading />
      ) : (
        <article className="markdown-body text-p3 text-ink-body">
          <parts.Markdown remarkPlugins={[parts.gfm]}>{text}</parts.Markdown>
        </article>
      )}
    </div>
  );
}

/** One sheet, already turned into rows of text. */
type Sheet = { name: string; rows: string[][]; totalRows: number };

/**
 * A spreadsheet, drawn as a plain table.
 *
 * The cells are put into the table by React, which escapes them, rather than
 * by SheetJS's `sheet_to_html`: a workbook is a reader's own upload, and its
 * text must never be able to become markup on our page.
 *
 * A workbook may hold more rows than anyone can read in a side panel, so each
 * sheet stops at `SHEET_ROW_LIMIT` and says how many rows it left out.
 */
function SheetPreview({ src, className }: { src: string; className?: string }) {
  const { bytes, failed } = useFileBytes(src);
  const [sheets, setSheets] = useState<Sheet[] | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!bytes) return;
    let current = true;
    setReadFailed(false);

    // Loaded here, not at the top of the file: the library is only needed by
    // a reader who opens a spreadsheet.
    import("xlsx")
      .then((XLSX) => {
        const book = XLSX.read(new Uint8Array(bytes), { type: "array" });
        const read = book.SheetNames.map((name) => {
          // header: 1 gives rows as arrays, so a column called "__proto__"
          // stays a heading and never becomes a key.
          const all = XLSX.utils.sheet_to_json<string[]>(book.Sheets[name], {
            header: 1,
            raw: false,
            defval: "",
          });
          return {
            name,
            rows: all.slice(0, SHEET_ROW_LIMIT),
            totalRows: all.length,
          };
        });
        if (current) {
          setSheets(read);
          setActive(0);
        }
      })
      .catch(() => current && setReadFailed(true));

    return () => {
      current = false;
    };
  }, [bytes]);

  if (failed || readFailed) return <PreviewFailed className={className} />;
  if (!sheets) {
    return (
      <div className={className}>
        <PreviewLoading />
      </div>
    );
  }

  const sheet = sheets[active] ?? sheets[0];
  if (!sheet || sheet.rows.length === 0) {
    return (
      <div className={className}>
        <p className="text-p3 text-ink-secondary p-6 text-center">
          {FILE_PREVIEW_COPY.sheetEmpty}
        </p>
      </div>
    );
  }

  const [headRow, ...bodyRows] = sheet.rows;

  return (
    <div className={className}>
      {/* A workbook with one sheet needs no tabs. */}
      {sheets.length > 1 && (
        <div
          role="tablist"
          aria-label={FILE_PREVIEW_COPY.sheetTabs}
          className="border-line flex flex-wrap gap-2 border-b px-4 py-3"
        >
          {sheets.map((item, index) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => setActive(index)}
              className={
                index === active
                  ? "rounded-pill bg-inverse text-on-inverse text-c1 px-3 py-1.5"
                  : "rounded-pill border-line text-c1 text-ink-secondary hover:bg-subtle border px-3 py-1.5"
              }
            >
              {item.name}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {headRow.map((cell, index) => (
                <th
                  key={index}
                  scope="col"
                  className="border-line bg-subtle text-c1 text-ink border px-3 py-2 text-left font-medium whitespace-nowrap"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {headRow.map((_, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="border-line text-c1 text-ink-body border px-3 py-1.5 align-top"
                  >
                    {row[cellIndex] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sheet.totalRows > sheet.rows.length && (
        <p className="text-c1 text-ink-secondary px-4 py-3">
          {FILE_PREVIEW_COPY.moreRows(sheet.rows.length, sheet.totalRows)}
        </p>
      )}
    </div>
  );
}

function PreviewLoading() {
  return (
    <div className="space-y-3 p-6" aria-label={FILE_PREVIEW_COPY.loading}>
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-3" />
      <Skeleton className="h-3" />
      <Skeleton className="h-3 w-5/6" />
    </div>
  );
}

function PreviewFailed({ className }: { className?: string }) {
  return (
    <div className={className}>
      <p className="text-p3 text-ink-secondary p-6 text-center">
        {FILE_PREVIEW_COPY.failed}
      </p>
    </div>
  );
}
