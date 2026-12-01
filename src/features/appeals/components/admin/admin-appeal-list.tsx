"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CircleCheck,
  CircleX,
  Clock,
  ListFilter,
  MessagesSquare,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";
import { decideAppealAction } from "@/actions/appeal.action";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  ADMIN_APPEAL_COPY,
  ADMIN_APPEAL_ERROR_COPY,
  ADMIN_APPEAL_ERROR_FALLBACK,
  ADMIN_APPEAL_PAGE_SIZE,
  ADMIN_APPEAL_SCREEN_COPY,
  APPEAL_APPROVED_STATUS,
  APPEAL_FILTER_ALL,
  APPEAL_STATUSES,
  APPEAL_STATUS_LABEL,
  APPEAL_STATUS_TONE,
} from "@/constants/appeals";
import { ADMIN_SIGN_IN_URL, RETURN_TO_PARAM } from "@/constants/auth";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { dayInZone } from "@/features/audit-log/dates";
import { formatDay, initials } from "@/features/audit-log/format";
import { ModerationSelect } from "@/features/moderation/components/moderation-select";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import { cn } from "@/lib/utils";
import type {
  AdminAppeal,
  AdminAppealPage,
  AppealCounts,
  AppealDecisionKind,
  AppealStatus,
} from "@/types/appeal";
import {
  AppealsError,
  useAppealCounts,
  useAppealPage,
  type AppealListQuery,
} from "../../hooks";
import { monthRange } from "../../month";
import { AdminAppealDrawer } from "./admin-appeal-drawer";
import { AppealDecisionDialog } from "./appeal-decision-dialog";

const filterIconClass = "size-4 shrink-0";

const statusIcon: Record<AppealStatus, React.ReactNode> = {
  PENDING: <Clock className={`${filterIconClass} text-warning-text`} aria-hidden />,
  APPROVED: (
    <CircleCheck className={`${filterIconClass} text-success-text`} aria-hidden />
  ),
  REJECTED: <CircleX className={`${filterIconClass} text-danger-text`} aria-hidden />,
};

const statusOptions = [
  {
    value: APPEAL_FILTER_ALL,
    label: "All",
    icon: <ListFilter className={filterIconClass} aria-hidden />,
  },
  ...APPEAL_STATUSES.map((s) => ({
    value: s,
    label: APPEAL_STATUS_LABEL[s],
    icon: statusIcon[s],
  })),
];

// Avatar colors, picked by the owner's place in the list.
const avatarTones = [
  "bg-success-tint text-success-text",
  "bg-info-tint text-info-text",
  "bg-warning-tint text-warning-text",
  "bg-danger-tint text-danger-text",
];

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

/**
 * Admin "Appeals": numbers on top, the appeal table, and the detail drawer
 * with Approve / Reject. `initialAppeal` opens the drawer on that appeal
 * (used by /admin/appeals/[appealId]).
 */
export function AdminAppealList({
  initial,
  initialAppeal,
}: {
  initial: {
    query: AppealListQuery;
    data: AdminAppealPage | null;
    counts: AppealCounts;
    /** The month range the server counted with. */
    range: { from: string; to: string };
    /** Time zone the server rendered with. The browser's is used after hydration. */
    timeZone: string;
  };
  initialAppeal?: AdminAppeal;
}) {
  const timeZone = useViewerTimeZone(initial.timeZone);
  const [now] = useState(() => new Date());
  const [status, setStatus] = useState(initial.query.status);
  const [page, setPage] = useState(1);
  // The drawer keeps its own copy, so an appeal opened by link (maybe not on
  // this page) and a decision just made both show right away.
  const [open, setOpen] = useState<AdminAppeal | null>(initialAppeal ?? null);
  const [deciding, setDeciding] = useState<AppealDecisionKind | null>(null);
  const toast = useAccountToast();
  const queryClient = useQueryClient();

  const appeals = useAppealPage({ status, page: page - 1 }, initial);
  const counts = useAppealCounts(monthRange(now, timeZone), {
    range: initial.range,
    data: initial.counts,
  }).data;
  const rows = appeals.data?.appeals ?? [];

  const errorCode =
    appeals.error instanceof AppealsError
      ? appeals.error.errorCode
      : appeals.error
        ? "INTERNAL_ERROR"
        : null;
  const signedOut = errorCode === "HTTP_401" || errorCode === "UNAUTHENTICATED";

  async function decide(note: string) {
    if (!open || !deciding) return;
    const kind = deciding;
    const approved = kind === "approve";
    setDeciding(null);
    const result = await decideAppealAction(kind, open.id, note);
    if (result.errorCode) {
      // The API may still ask for a reason to approve, though the product rule says it is optional.
      const needsReason =
        approved &&
        !note &&
        (result.errorCode === "REASON_REQUIRED" ||
          result.errorCode === "VALIDATION_FAILED");
      toast.show({
        tone: "danger",
        title: ADMIN_APPEAL_SCREEN_COPY.actionFailedTitle,
        description: needsReason
          ? ADMIN_APPEAL_SCREEN_COPY.approveNeedsReason
          : (ADMIN_APPEAL_ERROR_COPY[result.errorCode] ?? ADMIN_APPEAL_ERROR_FALLBACK),
      });
      return;
    }
    // Approve returns the chatbot as PAUSED; reject leaves it DISABLED.
    setOpen({
      ...open,
      status: approved ? "APPROVED" : "REJECTED",
      chatbot: approved
        ? { ...open.chatbot, status: APPEAL_APPROVED_STATUS }
        : open.chatbot,
      decision: {
        by: ADMIN_APPEAL_SCREEN_COPY.decidedByYou,
        at: new Date().toISOString(),
        note: note || null,
      },
    });
    toast.show({
      tone: approved ? "success" : "danger",
      title: approved ? ADMIN_APPEAL_COPY.approveDone : ADMIN_APPEAL_COPY.rejectDone,
    });
    queryClient.invalidateQueries({ queryKey: ["admin-appeals"] });
    queryClient.invalidateQueries({ queryKey: ["admin-appeal-counts"] });
  }

  const columns: DataTableColumn<AdminAppeal>[] = [
    {
      key: "chatbot",
      header: "Chatbot",
      cell: (row) => (
        <span className="text-p4 text-ink font-bold">{row.chatbot.name}</span>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      cell: (row) => {
        const index = rows.findIndex((appeal) => appeal.id === row.id);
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
                {row.owner?.name ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
              </span>
              <span className="text-c1 text-ink-secondary">
                {row.owner?.email ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "message",
      header: "Message",
      cell: (row) => (
        <span className="text-p4 text-ink-body line-clamp-2 max-w-sm whitespace-normal">
          {row.message}
        </span>
      ),
    },
    {
      key: "submitted",
      header: "Submitted",
      cell: (row) => formatDay(dayInZone(new Date(row.submittedAt), timeZone)),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusPill
          tone={APPEAL_STATUS_TONE[row.status]}
          className="text-c3 min-w-0 px-2.5 tracking-wider"
        >
          {row.status}
        </StatusPill>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (row) => (
        <Button
          type="button"
          variant="outline"
          className="rounded-pill text-btn-sm h-10 px-5 hover:bg-black hover:text-white"
          aria-label={`View appeal for ${row.chatbot.name}`}
          onClick={(event) => {
            // The row is clickable too; one click is enough.
            event.stopPropagation();
            setOpen(row);
          }}
        >
          {ADMIN_APPEAL_COPY.view}
        </Button>
      ),
    },
  ];

  return (
    <div className="mt-8 flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <SummaryCard
          tone="bg-warning-tint"
          icon={
            <MessagesSquare className="text-warning-text size-6" aria-hidden />
          }
          title={ADMIN_APPEAL_COPY.pendingTitle}
          value={counts?.pending ?? null}
          note={ADMIN_APPEAL_COPY.pendingNote}
        />
        <SummaryCard
          tone="bg-success-tint"
          icon={
            <UserRoundCheck className="text-success-text size-6" aria-hidden />
          }
          title={ADMIN_APPEAL_COPY.approvedTitle}
          value={counts?.approvedThisMonth ?? null}
          note={ADMIN_APPEAL_COPY.approvedNote}
        />
        <SummaryCard
          tone="bg-danger-tint"
          icon={<UserRoundX className="text-danger-text size-6" aria-hidden />}
          title={ADMIN_APPEAL_COPY.rejectedTitle}
          value={counts?.rejectedThisMonth ?? null}
          note={ADMIN_APPEAL_COPY.rejectedNote}
        />
      </div>

      <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-h5 text-ink">{ADMIN_APPEAL_COPY.listTitle}</h2>
            <p className="text-p3 text-ink-secondary mt-1">
              {ADMIN_APPEAL_COPY.listNote}
            </p>
          </div>
          <ModerationSelect
            label="Status"
            valuePrefix="Status:"
            options={statusOptions}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            className="w-56 max-w-full"
          />
        </div>

        {errorCode ? (
          <div
            role="alert"
            className="border-line rounded-small bg-page mt-6 flex flex-col items-start gap-3 border p-5"
          >
            <p className="text-p4 text-ink font-bold">
              {ADMIN_APPEAL_SCREEN_COPY.loadTitle}
            </p>
            <p className="text-p3 text-ink-secondary">
              {ADMIN_APPEAL_ERROR_COPY[errorCode] ?? ADMIN_APPEAL_ERROR_FALLBACK}
            </p>
            {signedOut ? (
              <Button
                asChild
                variant="outline"
                className="rounded-pill text-btn-sm h-10 px-5"
              >
                <a
                  href={`${ADMIN_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent("/admin/appeals")}`}
                >
                  {ADMIN_APPEAL_SCREEN_COPY.signIn}
                </a>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="rounded-pill text-btn-sm h-10 px-5"
                onClick={() => appeals.refetch()}
              >
                {ADMIN_APPEAL_SCREEN_COPY.retry}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div
              aria-busy={appeals.isFetching}
              className={cn(
                "transition-opacity",
                appeals.isPlaceholderData && "opacity-60",
              )}
            >
              <DataTable
                className="mt-6"
                caption={ADMIN_APPEAL_COPY.listTitle}
                columns={columns}
                rows={rows}
                rowKey={(row) => row.id}
                onRowClick={(row) => setOpen(row)}
                emptyText={
                  appeals.isPending
                    ? ADMIN_APPEAL_SCREEN_COPY.loading
                    : ADMIN_APPEAL_COPY.listEmpty
                }
              />
            </div>

            <TablePagination
              className="mt-6 px-4"
              page={page}
              pageSize={ADMIN_APPEAL_PAGE_SIZE}
              total={appeals.data?.totalItems ?? 0}
              itemLabel="appeals"
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <AdminAppealDrawer
        appeal={open}
        timeZone={timeZone}
        onDecide={setDeciding}
        onClose={() => setOpen(null)}
      />

      <AppealDecisionDialog
        appeal={deciding ? open : null}
        kind={deciding ?? "approve"}
        timeZone={timeZone}
        onConfirm={decide}
        onCancel={() => setDeciding(null)}
      />

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}
