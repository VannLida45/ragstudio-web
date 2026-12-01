"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Bot,
  Calendar,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Cpu,
  ListFilter,
  Scale,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { DateRangeDialog } from "@/components/ui/date-range-dialog";
import { StatusPill, type PillTone } from "@/components/ui/status-pill";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_ICON,
  AUDIT_ACTION_LABEL,
  AUDIT_ACTION_TONE,
  AUDIT_DATE_RANGES,
  AUDIT_FILTER_ALL,
  AUDIT_LOG_COPY,
  AUDIT_LOG_ERROR,
  AUDIT_LOG_ERROR_FALLBACK,
  AUDIT_PAGE_SIZE,
  AUDIT_SIGNED_OUT_CODES,
  AUDIT_TARGET_LABEL,
  AUDIT_TARGET_TYPES,
  AUDIT_UNKNOWN,
  type AuditDateRange,
  type AuditTargetType,
} from "@/constants/audit-log";
import { ADMIN_SIGN_IN_URL, RETURN_TO_PARAM } from "@/constants/auth";
import { cn } from "@/lib/utils";
import { currentTimeZone, dayInZone } from "../dates";
import { buildAuditQuery, DEFAULT_AUDIT_FILTERS, type AuditFilters } from "../filters";
import { formatDateTimeInZone, formatDay, initials } from "../format";
import { AuditLogError, useAuditLogs } from "../hooks";
import type { AuditEntry, AuditLogInitial } from "../types";
import { AuditLogDetail } from "./audit-log-detail";
import { AuditLogFilterMenu } from "./audit-log-filter-menu";
import { targetText } from "../target-text";

// Avatar colors, picked by the admin's place in the list.
const avatarTones = [
  "bg-warning-tint text-warning-text",
  "bg-danger-tint text-danger-text",
  "bg-info-tint text-info-text",
];

const filterIconClass = "size-4 shrink-0";

/** Action icons use the same colour as the action's pill in the table. */
const toneTextClass: Record<PillTone, string> = {
  success: "text-success-text",
  warning: "text-warning-text",
  alert: "text-alert-text",
  danger: "text-danger-text",
  info: "text-info-text",
  neutral: "text-neutral-text",
};

const targetIcon: Record<AuditTargetType, LucideIcon> = {
  USER: UserRound,
  CHATBOT: Bot,
  APPEAL: Scale,
  MODEL: Cpu,
};

const dateIcon: Record<AuditDateRange, LucideIcon> = {
  today: Calendar,
  "7d": CalendarDays,
  "30d": CalendarRange,
  custom: CalendarClock,
};

function filterIcon(Icon: LucideIcon, className?: string) {
  return <Icon className={cn(filterIconClass, className)} aria-hidden />;
}

const allOption = {
  value: AUDIT_FILTER_ALL,
  label: "All",
  icon: filterIcon(ListFilter),
};

// The time zone never changes while the page is open, so there is nothing to subscribe to.
const subscribeNever = () => () => {};

/** Log list card: filters on top, then the table and its page buttons. */
export function AuditLogList({ initial }: { initial: AuditLogInitial }) {
  // The admin's own time zone. While the page hydrates it is the server's one,
  // so the first render matches the HTML from the server.
  const timeZone = useSyncExternalStore(
    subscribeNever,
    currentTimeZone,
    () => initial.timeZone,
  );
  const [now] = useState(() => new Date());
  const [filters, setFilters] = useState(DEFAULT_AUDIT_FILTERS);
  const [page, setPage] = useState(1);
  // The drawer keeps showing the last entry while it slides out, so open is separate from selected.
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [rangeDialogOpen, setRangeDialogOpen] = useState(false);

  const query = buildAuditQuery(filters, page - 1, timeZone, now);
  const logs = useAuditLogs(query, initial);

  // Every filter change goes back to page 1, so we never land on a page that no longer exists.
  function setFilter<K extends keyof AuditFilters>(key: K, value: AuditFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  function openDetail(entry: AuditEntry) {
    setSelected(entry);
    setDrawerOpen(true);
  }

  const adminIndex = (adminId: string) =>
    Math.max(0, initial.admins.findIndex((a) => a.userId === adminId));

  // Once a custom range is applied, the dropdown shows it instead of "Custom range…".
  const customApplied = filters.range === "custom" && Boolean(filters.from && filters.to);
  const dateOptions = AUDIT_DATE_RANGES.map((option) => ({
    ...option,
    icon: filterIcon(dateIcon[option.value]),
    ...(option.value === "custom" &&
      customApplied && {
        label: `${formatDay(filters.from)} – ${formatDay(filters.to)}`,
      }),
  }));

  const columns: DataTableColumn<AuditEntry>[] = [
    {
      key: "date",
      header: "Date",
      cell: (row) => formatDateTimeInZone(row.createdAt, timeZone),
    },
    {
      key: "admin",
      header: "Admin",
      cell: (row) => {
        const name = row.adminName ?? AUDIT_UNKNOWN;
        return (
          <span className="flex items-center gap-3">
            <Avatar size="lg">
              <AvatarFallback
                className={`text-c2 font-bold ${avatarTones[adminIndex(row.adminId) % avatarTones.length]}`}
              >
                {row.adminName ? initials(row.adminName) : "?"}
              </AvatarFallback>
            </Avatar>
            <span className="flex flex-col">
              <span className="text-p4 text-ink font-bold">{name}</span>
              <span className="text-c1 text-ink-secondary">
                {row.adminEmail ?? AUDIT_UNKNOWN}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "action",
      header: "Action type",
      cell: (row) => (
        <StatusPill
          tone={AUDIT_ACTION_TONE[row.action] ?? "neutral"}
          className="text-c3 min-w-0 px-2.5 tracking-wider"
        >
          {AUDIT_ACTION_LABEL[row.action] ?? row.action}
        </StatusPill>
      ),
    },
    {
      key: "target",
      header: "Target",
      // Like Reason, but gets the bigger share of the leftover space.
      className: "w-3/5 max-w-0",
      cell: (row) => {
        const text = targetText(row);
        return (
          <span className="block truncate" title={text}>
            {text}
          </span>
        );
      },
    },
    {
      key: "reason",
      header: "Reason",
      // max-w-0 + a width share: this column takes part of the space that is left and cuts
      // long text with "…", so the table never needs a horizontal scroll bar.
      className: "w-2/5 max-w-0",
      cell: (row) => (
        <span
          className="text-ink-secondary block truncate"
          title={row.reason ?? undefined}
        >
          {row.reason ?? "—"}
        </span>
      ),
    },
    {
      key: "view",
      header: <span className="sr-only">Details</span>,
      cell: (row) => (
        <Button
          type="button"
          variant="outline"
          className="rounded-pill text-btn-sm h-10 px-5 hover:bg-black hover:text-white"
          aria-label={`View ${row.action} on ${row.targetName ?? AUDIT_UNKNOWN}`}
          onClick={(event) => {
            // The row opens the detail too, so stop the click here to open it only once.
            event.stopPropagation();
            openDetail(row);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  const errorCode =
    logs.error instanceof AuditLogError ? logs.error.errorCode : logs.error ? "INTERNAL_ERROR" : null;
  const signedOut = errorCode !== null && AUDIT_SIGNED_OUT_CODES.includes(errorCode);
  const signInHref = `${ADMIN_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent("/admin/audit-log")}`;

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-s1 text-ink">Log list</h3>
          <p className="text-p3 text-ink-secondary">
            Filter by admin, action, target and date range
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <AuditLogFilterMenu
            label="Admin"
            valuePrefix="Admin:"
            className="min-w-52"
            options={[
              allOption,
              ...initial.admins.map((a) => ({
                value: a.userId,
                label: a.fullName ?? a.email,
                icon: filterIcon(UserRound),
              })),
            ]}
            value={filters.adminId}
            onChange={(value) => setFilter("adminId", value)}
          />
          <AuditLogFilterMenu
            label="Action type"
            valuePrefix="Action:"
            className="min-w-64"
            options={[
              allOption,
              ...AUDIT_ACTIONS.map((a) => ({
                value: a,
                label: AUDIT_ACTION_LABEL[a],
                icon: filterIcon(AUDIT_ACTION_ICON[a], toneTextClass[AUDIT_ACTION_TONE[a]]),
              })),
            ]}
            value={filters.action}
            onChange={(value) => setFilter("action", value)}
          />
          <AuditLogFilterMenu
            label="Target type"
            valuePrefix="Target:"
            className="min-w-40"
            options={[
              allOption,
              ...AUDIT_TARGET_TYPES.map((t) => ({
                value: t,
                label: AUDIT_TARGET_LABEL[t],
                icon: filterIcon(targetIcon[t]),
              })),
            ]}
            value={filters.target}
            onChange={(value) => setFilter("target", value)}
          />
          <AuditLogFilterMenu
            label="Date range"
            // The applied dates are long, so they show without the "Date range:" prefix.
            valuePrefix={customApplied ? undefined : "Date range:"}
            className="min-w-60"
            options={dateOptions}
            value={filters.range}
            onChange={(value) =>
              // "Custom range…" opens the pop-up. The filter only changes when the user applies it.
              value === "custom"
                ? setRangeDialogOpen(true)
                : setFilter("range", value as AuditDateRange)
            }
          />
        </div>
      </div>

      {errorCode ? (
        <div
          role="alert"
          className="border-line rounded-small bg-page mt-6 flex flex-col items-start gap-3 border p-5"
        >
          <p className="text-p4 text-ink font-bold">{AUDIT_LOG_COPY.errorTitle}</p>
          <p className="text-p3 text-ink-secondary">
            {AUDIT_LOG_ERROR[errorCode] ?? AUDIT_LOG_ERROR_FALLBACK}
          </p>
          {signedOut ? (
            <Button asChild variant="outline" className="rounded-pill text-btn-sm h-10 px-5">
              <a href={signInHref}>{AUDIT_LOG_COPY.signIn}</a>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="rounded-pill text-btn-sm h-10 px-5"
              onClick={() => logs.refetch()}
            >
              {AUDIT_LOG_COPY.retry}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div
            aria-busy={logs.isFetching}
            className={cn("transition-opacity", logs.isPlaceholderData && "opacity-60")}
          >
            <DataTable
              className="mt-6"
              caption="Admin action log"
              columns={columns}
              rows={logs.data?.items ?? []}
              rowKey={(row) => row.auditLogId}
              onRowClick={openDetail}
              emptyText={logs.isPending ? AUDIT_LOG_COPY.loading : AUDIT_LOG_COPY.empty}
            />
          </div>

          <TablePagination
            className="mt-6 px-4"
            page={page}
            pageSize={AUDIT_PAGE_SIZE}
            total={logs.data?.totalItems ?? 0}
            itemLabel="log entries"
            onPageChange={setPage}
          />
        </>
      )}

      <AuditLogDetail
        entry={selected}
        timeZone={timeZone}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />

      <DateRangeDialog
        open={rangeDialogOpen}
        onOpenChange={setRangeDialogOpen}
        from={filters.from}
        to={filters.to}
        maxDate={dayInZone(now, timeZone)}
        subject="audit log"
        onApply={({ from, to }) => {
          setFilters((current) => ({ ...current, range: "custom", from, to }));
          setPage(1);
        }}
      />
    </section>
  );
}
