"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Cpu,
  MessageSquareWarning,
} from "lucide-react";
import {
  runModerationAction,
  type ModerationActionResult,
} from "@/actions/moderation.action";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { TablePagination } from "@/components/ui/table-pagination";
import { ADMIN_SIGN_IN_URL, RETURN_TO_PARAM } from "@/constants/auth";
import {
  MODERATION_CHANNEL_LABEL,
  MODERATION_ERROR_COPY,
  MODERATION_ERROR_FALLBACK,
  MODERATION_FILTER_ALL,
  MODERATION_PAGE_SIZE,
  MODERATION_SCREEN_COPY,
  MODERATION_SORTS,
  MODERATION_STATUSES,
  type ModerationSort,
} from "@/constants/moderation";
import { CHATBOT_STATUS_LABEL } from "@/constants/chatbot";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { initials } from "@/features/audit-log/format";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import { cn } from "@/lib/utils";
import { formatDayInZone } from "../dates";
import { CHATBOT_STATUS_PILL_TONE } from "../format";
import { ModerationError, useReportedChatbots } from "../hooks";
import type {
  ModerationQuery,
  ModerationStatusFilter,
  ModerationSummary,
  ReportedChatbotRow,
  ReportedChatbotsData,
} from "../types";
import { ModerationSelect } from "./moderation-select";
import { ReenableChatbotModal } from "./reenable-chatbot-modal";

const filterIconClass = "size-4 shrink-0";

const statusOptions = [
  { value: MODERATION_FILTER_ALL, label: "All" },
  ...MODERATION_STATUSES.map((status) => ({
    value: status,
    label: CHATBOT_STATUS_LABEL[status],
  })),
];

const sortIcon: Record<ModerationSort, React.ReactNode> = {
  most: <ArrowDownWideNarrow className={filterIconClass} aria-hidden />,
  fewest: <ArrowUpNarrowWide className={filterIconClass} aria-hidden />,
};

const sortOptions = MODERATION_SORTS.map((option) => ({
  ...option,
  icon: sortIcon[option.value],
}));

// Avatar colors, picked by the owner's place in the list.
const avatarTones = [
  "bg-info-tint text-info-text",
  "bg-warning-tint text-warning-text",
  "bg-success-tint text-success-text",
  "bg-danger-tint text-danger-text",
];

function errorText({ errorCode }: ModerationActionResult) {
  return MODERATION_ERROR_COPY[errorCode ?? ""] ?? MODERATION_ERROR_FALLBACK;
}

function SummaryCard({
  tone,
  icon,
  title,
  value,
  note,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  /** Null when it could not be loaded. */
  value: number | null;
  note: string;
}) {
  return (
    <section className={`${tone} rounded-card-sm border-line border p-6`}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-12 shrink-0 items-center justify-center">
          {icon}
        </span>
        <h2 className="text-p2 text-ink">{title}</h2>
      </div>
      <p className="text-h1 text-ink tabular mt-6">{value ?? "—"}</p>
      <p className="text-p3 text-ink-secondary mt-1">{note}</p>
    </section>
  );
}

/** Admin "Moderation": numbers on top, then the table of reported chatbots. */
export function ModerationList({
  summary,
  initial,
}: {
  summary: ModerationSummary;
  initial: {
    query: ModerationQuery;
    data: ReportedChatbotsData | null;
    /** Time zone the server rendered with. The browser's is used after hydration. */
    timeZone: string;
  };
}) {
  const timeZone = useViewerTimeZone(initial.timeZone);
  const [sort, setSort] = useState<ModerationSort>(initial.query.sort);
  const [status, setStatus] = useState<ModerationStatusFilter>(
    initial.query.status,
  );
  const [page, setPage] = useState(1);
  const router = useRouter();
  const [reenabling, setReenabling] = useState<ReportedChatbotRow | null>(null);
  const toast = useAccountToast();

  const chatbots = useReportedChatbots({ sort, status, page: page - 1 }, initial);
  const rows = chatbots.data?.rows ?? [];

  const errorCode =
    chatbots.error instanceof ModerationError
      ? chatbots.error.errorCode
      : chatbots.error
        ? "INTERNAL_ERROR"
        : null;
  const signedOut = errorCode === "HTTP_401" || errorCode === "UNAUTHENTICATED";

  async function reenable(row: ReportedChatbotRow, reason: string) {
    setReenabling(null);
    const result = await runModerationAction("reenable", row.id, reason);
    if (result.errorCode) {
      toast.show({
        tone: "danger",
        title: MODERATION_SCREEN_COPY.actionFailedTitle,
        description: errorText(result),
      });
      return;
    }
    toast.show({ tone: "success", title: `${row.name ?? "Chatbot"} re-enabled` });
    chatbots.refetch();
  }

  const columns: DataTableColumn<ReportedChatbotRow>[] = [
    {
      key: "chatbot",
      header: "Chatbot",
      cell: (row) => (
        <span className="flex flex-col">
          <span className="text-p4 text-ink font-bold">{row.name ?? "—"}</span>
          <span className="text-c1 text-ink-secondary">
            {row.channels.map((c) => MODERATION_CHANNEL_LABEL[c]).join(" · ")}
          </span>
        </span>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      cell: (row) => {
        const index = rows.findIndex((bot) => bot.id === row.id);
        return (
          <span className="flex items-center gap-3">
            <Avatar size="lg">
              <AvatarFallback
                className={`text-c2 font-bold ${avatarTones[index % avatarTones.length]}`}
              >
                {row.owner ? initials(row.owner.name) : "?"}
              </AvatarFallback>
            </Avatar>
            <span className="flex flex-col">
              <span className="text-p4 text-ink font-bold">
                {row.owner?.name ?? "—"}
              </span>
              <span className="text-c1 text-ink-secondary">
                {row.owner?.email ?? "—"}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "open",
      header: "Open reports",
      cell: (row) => (
        <span className="text-ink font-bold tabular">{row.openReports}</span>
      ),
    },
    {
      key: "last",
      header: "Last report",
      cell: (row) => formatDayInZone(row.lastReportAt, timeZone),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) =>
        row.status ? (
          <StatusPill
            tone={CHATBOT_STATUS_PILL_TONE[row.status]}
            className="text-c3 min-w-0 px-2.5 tracking-wider"
          >
            {row.status}
          </StatusPill>
        ) : (
          "—"
        ),
    },
    {
      key: "action",
      header: "Action",
      cell: (row) =>
        row.status === "DISABLED" ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-pill hover:bg-black hover:text-white text-btn-sm h-10 px-5"
            onClick={(event) => {
              // The row is clickable too, so this click must not open the review page.
              event.stopPropagation();
              setReenabling(row);
            }}
          >
            Re-enable
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            className="rounded-pill text-btn-sm h-10 px-5 hover:bg-black hover:text-white"
          >
            <Link
              href={`/admin/moderation/${row.id}`}
              aria-label={`Review ${row.name ?? "chatbot"}`}
              onClick={(event) => event.stopPropagation()}
            >
              Review
            </Link>
          </Button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Moderation"
        description="Review reported chatbots and take action. Every action needs a reason."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <SummaryCard
            tone="bg-danger-tint"
            icon={
              <MessageSquareWarning
                className="text-danger-text size-6"
                aria-hidden
              />
            }
            title="Open reports"
            value={summary.openReports}
            note={`Across ${summary.reportedChatbots ?? "—"} chatbots`}
          />
          <SummaryCard
            tone="bg-warning-tint"
            icon={<Cpu className="text-warning-text size-6" aria-hidden />}
            title="Reported chatbots"
            value={summary.reportedChatbots}
            note="With at least 1 open report"
          />
          <SummaryCard
            tone="bg-danger-tint"
            icon={<Cpu className="text-danger-text size-6" aria-hidden />}
            title="Disabled chatbots"
            value={summary.disabledChatbots}
            note="Force disabled by admin"
          />
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">Reported chatbots</h2>
              <p className="text-p3 text-ink-secondary mt-1">
                Chatbots with reported answers
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ModerationSelect
                label="Status"
                valuePrefix="Status:"
                options={statusOptions}
                value={status}
                onChange={(value) => {
                  setStatus(value as ModerationStatusFilter);
                  setPage(1);
                }}
                className="w-56 max-w-full"
              />
              <ModerationSelect
                label="Sort"
                valuePrefix="Sort:"
                options={sortOptions}
                value={sort}
                onChange={(value) => {
                  setSort(value as ModerationSort);
                  setPage(1);
                }}
                className="w-64 max-w-full"
              />
            </div>
          </div>

          {errorCode ? (
            <div
              role="alert"
              className="border-line rounded-small bg-page mt-6 flex flex-col items-start gap-3 border p-5"
            >
              <p className="text-p4 text-ink font-bold">
                {MODERATION_SCREEN_COPY.loadTitle}
              </p>
              <p className="text-p3 text-ink-secondary">
                {MODERATION_ERROR_COPY[errorCode] ?? MODERATION_ERROR_FALLBACK}
              </p>
              {signedOut ? (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-pill text-btn-sm h-10 px-5"
                >
                  <a
                    href={`${ADMIN_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent("/admin/moderation")}`}
                  >
                    {MODERATION_SCREEN_COPY.signIn}
                  </a>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-pill text-btn-sm h-10 px-5"
                  onClick={() => chatbots.refetch()}
                >
                  {MODERATION_SCREEN_COPY.retry}
                </Button>
              )}
            </div>
          ) : (
            <>
              <div
                aria-busy={chatbots.isFetching}
                className={cn(
                  "transition-opacity",
                  chatbots.isPlaceholderData && "opacity-60",
                )}
              >
                <DataTable
                  className="mt-6"
                  caption="Reported chatbots"
                  columns={columns}
                  rows={rows}
                  rowKey={(row) => row.id}
                  onRowClick={(row) => router.push(`/admin/moderation/${row.id}`)}
                  emptyText={
                    chatbots.isPending
                      ? MODERATION_SCREEN_COPY.loading
                      : MODERATION_SCREEN_COPY.empty
                  }
                />
              </div>

              <TablePagination
                className="mt-6 px-4"
                page={page}
                pageSize={MODERATION_PAGE_SIZE}
                total={chatbots.data?.totalItems ?? 0}
                itemLabel="reported chatbots"
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      </div>

      {reenabling && (
        <ReenableChatbotModal
          open
          chatbotName={reenabling.name ?? "—"}
          owner={reenabling.owner ?? { name: "—", email: "—" }}
          onCancel={() => setReenabling(null)}
          onConfirm={(reason) => reenable(reenabling, reason)}
        />
      )}

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}
