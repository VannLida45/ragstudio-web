import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type DataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** Content of the footer row (e.g. a total). The footer shows when any column has one. */
  footer?: React.ReactNode;
  /** Classes for this column's header and cells (width, alignment, wrapping). */
  className?: string;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Read by screen readers. Not shown on screen. */
  caption: string;
  /** Shown in one row when there are no rows. */
  emptyText?: string;
  /** Makes each row clickable (and reachable with Tab + Enter). Buttons and links inside a row should stop the click. */
  onRowClick?: (row: T) => void;
  /**
   * "default" is the black rounded header bar on the page background.
   * "framed" is a grey header inside a rounded bordered box.
   */
  variant?: "default" | "framed";
  className?: string;
};

const headerClass = {
  default:
    "bg-inverse text-on-inverse text-eyebrow first:rounded-l-small last:rounded-r-small font-mono uppercase",
  framed: "bg-subtle text-ink-secondary text-c3 font-bold tracking-wider uppercase",
};

/**
 * Standard RAGStudio table: a rounded header bar, then rows split by thin lines.
 * Built on the shadcn/ui Table. Cells do not wrap unless a column adds `whitespace-normal`.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  emptyText = "Nothing to show yet.",
  onRowClick,
  variant = "default",
  className,
}: DataTableProps<T>) {
  const hasFooter = columns.some((column) => column.footer !== undefined);
  const framed = variant === "framed";

  const table = (
    <Table className={cn("text-p3", !framed && className)}>
      <caption className="sr-only">{caption}</caption>
      <TableHeader className="[&_tr]:border-0">
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={cn(
                "h-12 px-4",
                headerClass[variant],
                column.className,
              )}
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>

      <TableBody className={hasFooter ? "[&_tr:last-child]:border-b" : ""}>
        {rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell
              colSpan={columns.length}
              className="text-ink-muted px-4 py-8 text-center"
            >
              {emptyText}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => (
            <TableRow
              key={rowKey(row)}
              className={cn(
                "border-line hover:bg-subtle",
                onRowClick && "cursor-pointer",
              )}
              {...(onRowClick && {
                tabIndex: 0,
                onClick: () => onRowClick(row),
                onKeyDown: (event: React.KeyboardEvent) => {
                  // Only when the row itself has focus, not a button inside it.
                  if (
                    event.key === "Enter" &&
                    event.target === event.currentTarget
                  )
                    onRowClick(row);
                },
              })}
            >
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  className={cn("text-ink-body px-4 py-5", column.className)}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>

      {hasFooter && (
        <TableFooter className="border-0 bg-transparent">
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={cn("text-ink px-4 py-5 font-bold", column.className)}
              >
                {column.footer}
              </TableCell>
            ))}
          </TableRow>
        </TableFooter>
      )}
    </Table>
  );

  if (!framed) return table;

  return (
    <div
      className={cn(
        "rounded-card-sm border-line overflow-hidden border",
        className,
      )}
    >
      {table}
    </div>
  );
}
