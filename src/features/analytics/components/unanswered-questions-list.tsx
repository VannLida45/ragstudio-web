"use client";

import { intlLocale } from "@/i18n/locales";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "@/i18n/client";
import {
  Bot,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ListFilter,
  type LucideIcon,
} from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  ALL_CHATBOTS,
  UNANSWERED_DATE_RANGES,
  UNANSWERED_DEFAULT_RANGE,
  type UnansweredDateRange,
} from "@/constants/analytics";
import { ModerationSelect } from "@/features/moderation/components/moderation-select";
import { askedWithin } from "../answer-quality";
import { formatNumber } from "../format";
import { useUnansweredQuestions } from "../hooks";
import type {
  ChatbotOption,
  OverviewLoadError,
  UnansweredEntry,
} from "../types";
import { AnalyticsError, loadErrorOf } from "./analytics-states";
import {
  UNANSWERED_COLUMN_CLASS,
  UNANSWERED_TABLE_CLASS,
  UnansweredTableSkeleton,
} from "./unanswered-skeleton";

const PAGE_SIZE = 10;

const filterIconClass = "size-4 shrink-0";

const dateIcon: Record<UnansweredDateRange, LucideIcon> = {
  "7d": CalendarDays,
  "30d": CalendarRange,
  "90d": CalendarClock,
};

/** Text of this page, from messages. */
type Translate = ReturnType<typeof useTranslations<"analytics">>;

const dateOptions = (t: Translate) =>
  UNANSWERED_DATE_RANGES.map((r) => {
    const Icon = dateIcon[r.value];
    return {
      value: r.value,
      label: t(`unanswered.ranges.${r.value}`),
      icon: <Icon className={filterIconClass} aria-hidden />,
    };
  });

const columns = (t: Translate): DataTableColumn<UnansweredEntry>[] => [
  {
    key: "question",
    header: t("unanswered.columns.question"),
    className: UNANSWERED_COLUMN_CLASS.question,
    // Cut at 2 lines. The full text shows on hover.
    cell: (row) => (
      <span className="text-ink line-clamp-2 font-bold" title={row.question}>
        {row.question}
      </span>
    ),
  },
  {
    key: "reply",
    header: t("unanswered.columns.lastBotReply"),
    className: UNANSWERED_COLUMN_CLASS.reply,
    cell: (row) => (
      <span
        className="text-ink-secondary line-clamp-2"
        title={row.lastBotReply ?? undefined}
      >
        {row.lastBotReply ?? t("common.noValue")}
      </span>
    ),
  },
  {
    key: "channel",
    header: t("unanswered.columns.channel"),
    className: UNANSWERED_COLUMN_CLASS.channel,
    cell: (row) =>
      row.channel ? t(`channels.${row.channel}`) : t("common.noValue"),
  },
  {
    key: "times",
    header: t("unanswered.columns.times"),
    className: UNANSWERED_COLUMN_CLASS.times,
    cell: (row) => formatNumber(row.times),
  },
  {
    key: "date",
    header: t("unanswered.columns.lastAsked"),
    className: UNANSWERED_COLUMN_CLASS.date,
    cell: (row) => row.dateLabel,
  },
];

type UnansweredQuestionsListProps = {
  chatbots: ChatbotOption[];
  /** Rows for all chatbots, loaded on the server with the page. */
  initialEntries: UnansweredEntry[] | null;
  /** Set when the page could not load its first data. */
  loadError: OverviewLoadError | null;
};

/** Card with the full list of unanswered questions: filters, table and page buttons. */
export function UnansweredQuestionsList({
  chatbots,
  initialEntries,
  loadError,
}: UnansweredQuestionsListProps) {
  const t = useTranslations("analytics");
  const locale = useLocale();
  const router = useRouter();
  const [chatbotId, setChatbotId] = useState<string>(ALL_CHATBOTS);
  const [range, setRange] = useState<UnansweredDateRange>(
    UNANSWERED_DEFAULT_RANGE,
  );
  const [page, setPage] = useState(1);

  const query = useUnansweredQuestions(chatbotId, {
    initialData:
      chatbotId === ALL_CHATBOTS ? (initialEntries ?? undefined) : undefined,
  });

  if (loadError) {
    return <AnalyticsError reason={loadError} onRetry={() => router.refresh()} />;
  }
  if (chatbots.length === 0) {
    return <p className="text-p3 text-ink-secondary">{t("common.noChatbots")}</p>;
  }

  const chatbotOptions = [
    { id: ALL_CHATBOTS, name: t("common.allChatbots") },
    ...chatbots,
  ].map((bot) => {
    const Icon = bot.id === ALL_CHATBOTS ? ListFilter : Bot;
    return {
      value: bot.id,
      label: bot.name,
      icon: <Icon className={filterIconClass} aria-hidden />,
    };
  });

  // The API has no date filter, so the date range is applied here, to the last time asked.
  const days =
    UNANSWERED_DATE_RANGES.find((r) => r.value === range)?.days ?? 30;
  const now = new Date();
  const rows = (query.data ?? []).filter((entry) =>
    askedWithin(entry, days, now),
  );
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-h5 text-ink">{t("unanswered.title")}</h2>
          <p className="text-p3 text-ink-secondary mt-1">
            {t("unanswered.subtitle")}
            {query.data && (
              <> · {t("unanswered.total", { count: formatNumber(rows.length) })}</>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ModerationSelect
            label={t("common.chatbot")}
            valuePrefix={t("common.chatbotPrefix")}
            options={chatbotOptions}
            value={chatbotId}
            onChange={(value) => {
              setChatbotId(value);
              setPage(1);
            }}
            className="w-64 max-w-full"
          />
          <ModerationSelect
            label={t("unanswered.dateRange")}
            valuePrefix={t("unanswered.datePrefix")}
            options={dateOptions(t)}
            value={range}
            onChange={(value) => {
              setRange(value as UnansweredDateRange);
              setPage(1);
            }}
            className="w-56 max-w-full"
          />
        </div>
      </div>

      {query.data ? (
        <>
          <DataTable
            className={UNANSWERED_TABLE_CLASS}
            caption={t("unanswered.title")}
            columns={columns(t)}
            rows={pageRows}
            rowKey={(row) => row.id}
            emptyText={t("unanswered.noMatch")}
          />

          <TablePagination
            className="mt-6 px-4"
            page={page}
            pageSize={PAGE_SIZE}
            total={rows.length}
            itemLabel={t("unanswered.itemLabel")}
            labels={{
              summary: t("unanswered.showing", {
                shown: Math.max(
                  0,
                  Math.min(PAGE_SIZE, rows.length - (page - 1) * PAGE_SIZE),
                ).toLocaleString(intlLocale(locale)),
                total: rows.length.toLocaleString(intlLocale(locale)),
              }),
              previous: t("common.prev"),
              previousAria: t("common.previousPage"),
              next: t("common.next"),
              nextAria: t("common.nextPage"),
              page: (item) => t("common.page", { page: item }),
            }}
            onPageChange={setPage}
          />
        </>
      ) : query.isError ? (
        <div className="mt-6">
          <AnalyticsError
            reason={loadErrorOf(query.error)}
            onRetry={() => query.refetch()}
          />
        </div>
      ) : (
        <div role="status" aria-label={t("common.loading")} aria-busy="true">
          <UnansweredTableSkeleton />
        </div>
      )}
    </section>
  );
}
