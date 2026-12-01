"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ListFilter, ThumbsUp, TriangleAlert } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import {
  REPORT_REASON_COLOR,
  REPORT_STATUS_TONE,
  type ReportReason,
  type ReportStatus,
} from "@/constants/reports";
import {
  ModerationSelect,
  SelectDot,
} from "@/features/moderation/components/moderation-select";
import { cn } from "@/lib/utils";
import { formatNumber, percentOf } from "../format";
import { useAnswerQuality } from "../hooks";
import type { AnswerQuality, ReportedAnswer } from "../types";
import { AnalyticsError, loadErrorOf, PartFailed } from "./analytics-states";
import { AnswerQualitySkeleton } from "./dashboard-skeleton";
import { ReportDrawer } from "./report-drawer";
import { StatBadge } from "./stat-card";

const ALL = "all";

/** Text of this tab, from messages. */
type Translate = ReturnType<typeof useTranslations<"analytics">>;

const allOption = (t: Translate) => ({
  value: ALL,
  label: t("common.all"),
  icon: <ListFilter className="size-4 shrink-0" aria-hidden />,
});

/** Dot colour for each filter option, in the same style as the admin filters. */
const statusDot: Record<ReportStatus, string> = {
  OPEN: "bg-info-text",
  RESOLVED: "bg-success-text",
  DISMISSED: "bg-neutral-text",
};

const reasonDot: Record<ReportReason, string> = {
  INACCURATE: "bg-danger-text",
  UNHELPFUL: "bg-warning-text",
};

const statusOptions = (t: Translate) => [
  allOption(t),
  ...(Object.keys(REPORT_STATUS_TONE) as ReportStatus[]).map((s) => ({
    value: s,
    label: t(`reportStatusOption.${s}`),
    icon: <SelectDot className={statusDot[s]} />,
  })),
];

const reasonOptions = (t: Translate) => [
  allOption(t),
  ...(Object.keys(REPORT_REASON_COLOR) as ReportReason[]).map((r) => ({
    value: r,
    label: t(`reportReasonOption.${r}`),
    icon: <SelectDot className={reasonDot[r]} />,
  })),
];

const columns = (t: Translate): DataTableColumn<ReportedAnswer>[] => [
  {
    key: "question",
    header: t("answerQuality.columns.question"),
    className: "w-40 whitespace-normal",
    cell: (row) => <span className="text-p4 text-ink font-bold">{row.question}</span>,
  },
  {
    key: "answer",
    header: t("answerQuality.columns.botAnswer"),
    className: "w-44 whitespace-normal",
    cell: (row) => <span className="line-clamp-2">{row.botAnswer}</span>,
  },
  {
    key: "comment",
    header: t("answerQuality.columns.comment"),
    className: "w-40 whitespace-normal",
    // A dash when the guest left no comment, so the cell is not blank.
    cell: (row) =>
      row.comment || (
        <span className="text-ink-muted" aria-label={t("answerQuality.noComment")}>
          —
        </span>
      ),
  },
  {
    key: "reason",
    header: t("answerQuality.columns.reason"),
    className: "w-32",
    cell: (row) => (
      <span
        className={`text-c2 font-mono tracking-widest uppercase ${REPORT_REASON_COLOR[row.reason]}`}
      >
        {t(`reportReason.${row.reason}`)}
      </span>
    ),
  },
  {
    key: "channel",
    header: t("answerQuality.columns.channel"),
    className: "w-28",
    cell: (row) => t(`channels.${row.channel}`),
  },
  {
    key: "date",
    header: t("answerQuality.columns.date"),
    className: "w-20",
    cell: (row) => row.dateLabel,
  },
  {
    key: "status",
    header: t("answerQuality.columns.status"),
    className: "w-36",
    cell: (row) => (
      <StatusPill tone={REPORT_STATUS_TONE[row.status]}>
        {t(`reportStatus.${row.status}`)}
      </StatusPill>
    ),
  },
];

type AnswerQualityTabProps = {
  /** Chatbot picked in the filter above, or ALL_CHATBOTS. */
  chatbotId: string;
};

/** "Answer quality" tab: guest feedback, unanswered questions and reported answers. */
export function AnswerQualityTab({ chatbotId }: AnswerQualityTabProps) {
  const query = useAnswerQuality(chatbotId);

  if (query.data) {
    return (
      <AnswerQualityContent
        data={query.data}
        retrying={query.isFetching}
        onRetry={() => query.refetch()}
      />
    );
  }
  if (query.isError) {
    return (
      <AnalyticsError
        reason={loadErrorOf(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  }
  return <AnswerQualitySkeleton />;
}

function AnswerQualityContent({
  data,
  retrying,
  onRetry,
}: {
  data: AnswerQuality;
  retrying: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("analytics.answerQuality");
  const partFailed = <PartFailed retrying={retrying} onRetry={onRetry} />;

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="bg-success-tint rounded-card-sm border-line flex flex-col border p-6">
          <CardHeading
            icon={<ThumbsUp className="text-success-text size-5" aria-hidden />}
            title={t("feedbackTitle")}
            subtitle={t("feedbackSubtitle")}
          />
          {data.feedback ? (
            <Feedback {...data.feedback} />
          ) : (
            <div className="mt-6">{partFailed}</div>
          )}
        </section>

        <section className="bg-warning-tint rounded-card-sm border-line flex flex-col border p-6">
          <div className="flex items-start gap-3">
            <CardHeading
              icon={<TriangleAlert className="text-warning-text size-5" aria-hidden />}
              title={t("unansweredTitle")}
              subtitle={t("unansweredSubtitle")}
            />
            {data.unanswered && (
              <span className="ml-auto shrink-0">
                <StatBadge>
                  {t("questionsCount", { count: data.unanswered.total })}
                </StatBadge>
              </span>
            )}
          </div>

          {!data.unanswered ? (
            <div className="mt-6">{partFailed}</div>
          ) : data.unanswered.top.length === 0 ? (
            <p className="text-p3 text-ink-secondary mt-6">
              {t("noUnanswered")}
            </p>
          ) : (
            <ol className="mt-4 flex flex-col gap-2">
              {data.unanswered.top.map((q, i) => (
                <li
                  key={q.question}
                  className="bg-card rounded-small flex items-center gap-4 px-4 py-3"
                >
                  <span className="text-c1 text-ink-muted font-mono">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-p4 text-ink min-w-0 flex-1 truncate">
                    {q.question}
                  </span>
                  <span className="text-c2 text-ink shrink-0">
                    {t("timesCount", { count: q.count })}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {/* mt-auto keeps the link at the bottom of the card, however short the list is. */}
          <Link
            href="/dashboard/unanswered"
            className="text-p4 text-accent ml-auto mt-auto flex w-fit items-center gap-1 pt-4 font-bold hover:underline"
          >
            {t("viewAll")}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      </div>

      {data.reports ? (
        <ReportedAnswers reports={data.reports} />
      ) : (
        <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
          <h2 className="text-s1 text-ink mb-4">{t("reportedTitle")}</h2>
          {partFailed}
        </section>
      )}
    </>
  );
}

function Feedback({ helpful, notHelpful }: { helpful: number; notHelpful: number }) {
  const t = useTranslations("analytics.answerQuality");
  const helpfulRate = percentOf(helpful, helpful + notHelpful);

  return (
    <>
      <p className="mt-8 flex items-baseline gap-3">
        <span className="text-h1 text-ink tabular">{helpfulRate}%</span>
        <span className="text-p3 text-ink-secondary">{t("helpfulRate")}</span>
      </p>

      <div className="mt-6 flex h-3 gap-1" aria-hidden>
        <span className="bg-success rounded-pill" style={{ flexGrow: helpful }} />
        <span className="bg-danger/50 rounded-pill" style={{ flexGrow: notHelpful }} />
      </div>

      <dl className="mt-auto grid grid-cols-2 gap-3 pt-8">
        {[
          { label: t("helpful"), value: helpful },
          { label: t("notHelpful"), value: notHelpful },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-card rounded-small flex flex-col-reverse px-4 py-3"
          >
            <dt className="text-c1 text-ink-secondary">{item.label}</dt>
            <dd className="text-s1 text-ink tabular">{formatNumber(item.value)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Table of reported answers. The API only filters by status, so both filters run here. */
function ReportedAnswers({ reports }: { reports: ReportedAnswer[] }) {
  const t = useTranslations("analytics");
  const [status, setStatus] = useState(ALL);
  const [reason, setReason] = useState(ALL);
  // The report shown in the drawer, or null when the drawer is closed.
  const [open, setOpen] = useState<ReportedAnswer | null>(null);

  const countOf = (s: ReportStatus) => reports.filter((r) => r.status === s).length;
  const shownReports = reports.filter(
    (r) => (status === ALL || r.status === status) && (reason === ALL || r.reason === reason),
  );
  const filtered = status !== ALL || reason !== ALL;

  // Back to the defaults, as the "Clear filters" link does.
  function clearFilters() {
    setStatus(ALL);
    setReason(ALL);
  }

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-s1 text-ink">{t("answerQuality.reportedTitle")}</h2>
          <p className="text-p3 text-ink-secondary">
            {t("answerQuality.reportedSummary", {
              open: countOf("OPEN"),
              resolved: countOf("RESOLVED"),
              dismissed: countOf("DISMISSED"),
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Before the selects, so the last filter still lines up with the
              table edge, and always takes its space so the heading never moves. */}
          <Button
            variant="link"
            className={cn("text-accent px-1", !filtered && "invisible")}
            disabled={!filtered}
            onClick={clearFilters}
          >
            {t("common.clearFilters")}
          </Button>
          <ModerationSelect
            label={t("common.status")}
            valuePrefix={t("common.statusPrefix")}
            options={statusOptions(t)}
            value={status}
            onChange={setStatus}
            className="w-56 max-w-full"
          />
          <ModerationSelect
            label={t("common.reason")}
            valuePrefix={t("common.reasonPrefix")}
            options={reasonOptions(t)}
            value={reason}
            onChange={setReason}
            className="w-56 max-w-full"
          />
        </div>
      </div>

      <DataTable
        // Fixed layout so a filter never re-measures the columns: the table
        // keeps the same shape whatever rows are on screen. The widths add up
        // to less than the card, so the table stays as wide as the filters
        // above it and only scrolls on a narrow screen.
        className="mt-4 table-fixed"
        caption={t("answerQuality.reportedTitle")}
        columns={columns(t)}
        rows={shownReports}
        rowKey={(row) => row.id}
        onRowClick={setOpen}
        emptyText={
          reports.length === 0
            ? t("answerQuality.noReports")
            : t("answerQuality.noMatch")
        }
      />

      <ReportDrawer report={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function CardHeading({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="bg-card rounded-small flex size-12 shrink-0 items-center justify-center">
        {icon}
      </span>
      <div>
        <h2 className="text-s1 text-ink">{title}</h2>
        <p className="text-p3 text-ink-secondary">{subtitle}</p>
      </div>
    </div>
  );
}
