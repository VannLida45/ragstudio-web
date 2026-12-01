"use client";

import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type TablePaginationProps = {
  /** Current page, starting at 1. */
  page: number;
  pageSize: number;
  /** Number of items across all pages. */
  total: number;
  /** Plural name of the items, e.g. "users" → "Showing 5 of 1,284 users". */
  itemLabel: string;
  onPageChange: (page: number) => void;
  /** Translated text for translated screens. Without it, the bar is in English. */
  labels?: {
    summary: string;
    previous: string;
    previousAria: string;
    next: string;
    nextAria: string;
    page: (page: number) => string;
  };
  className?: string;
};

/**
 * Bar under a table: "Showing X of Y" on the left, page buttons on the right.
 * Shows the first, last and nearby pages; hidden runs become "…".
 */
export function TablePagination({
  page,
  pageSize,
  total,
  itemLabel,
  onPageChange,
  labels,
  className,
}: TablePaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const shown = Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize));

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-4",
        className,
      )}
    >
      <p className="text-p3 text-ink-muted">
        {labels?.summary ?? (
          <>
            Showing {shown.toLocaleString("en-US")} of{" "}
            {total.toLocaleString("en-US")} {itemLabel}
          </>
        )}
      </p>

      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              label={labels?.previous}
              aria-label={labels?.previousAria}
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            />
          </PaginationItem>

          {getPageItems(page, pageCount).map((item, index) => (
            <PaginationItem key={item === "ellipsis" ? `e${index}` : item}>
              {item === "ellipsis" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  isActive={item === page}
                  aria-label={labels?.page(item) ?? `Page ${item}`}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}

          <PaginationItem>
            <PaginationNext
              label={labels?.next}
              aria-label={labels?.nextAria}
              disabled={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

/** Page 1 of 214 → [1, 2, 3, "ellipsis", 214]. */
export function getPageItems(
  page: number,
  pageCount: number,
): (number | "ellipsis")[] {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 2) pages.add(3);
  if (page >= pageCount - 1) pages.add(pageCount - 2);

  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b);

  const items: (number | "ellipsis")[] = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev === 2) items.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) items.push("ellipsis");
    items.push(p);
  });
  return items;
}
