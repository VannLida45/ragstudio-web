"use client";

import { useRouter } from "next/navigation";
import { FileText, MessageSquare } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { formatNumber, formatStorage } from "../format";
import type { OverviewLoadError, UsageQuota, UsageRow } from "../types";
import { AnalyticsError, PartCard, PartFailed } from "./analytics-states";
import { QuotaCard } from "./quota-card";

function sum(rows: UsageRow[], pick: (row: UsageRow) => number) {
  return rows.reduce((total, row) => total + pick(row), 0);
}

/** Text of this tab, from messages. */
type Translate = ReturnType<typeof useTranslations<"analytics">>;

const columns = (
  rows: UsageRow[],
  t: Translate,
): DataTableColumn<UsageRow>[] => [
  {
    key: "chatbot",
    header: t("usage.columns.chatbot"),
    className: "w-full",
    cell: (row) => (
      <span className="flex items-center gap-4">
        <span className="text-p4 text-ink font-bold">{row.name}</span>
        <StatusPill tone={CHATBOT_STATUS_TONE[row.status]}>
          {t(`chatbotStatus.${row.status}`)}
        </StatusPill>
      </span>
    ),
    footer: t("usage.total"),
  },
  {
    key: "documents",
    header: t("usage.columns.documents"),
    cell: (row) => formatNumber(row.documents),
    footer: formatNumber(sum(rows, (r) => r.documents)),
  },
  {
    key: "storage",
    header: t("usage.columns.storage"),
    cell: (row) =>
      row.storageBytes === null
        ? t("common.unavailable")
        : formatStorage(row.storageBytes),
    // The total is only right when every row loaded.
    footer: rows.some((r) => r.storageBytes === null)
      ? t("common.unavailable")
      : formatStorage(sum(rows, (r) => r.storageBytes ?? 0)),
  },
  {
    key: "indexSize",
    header: t("usage.columns.indexSize"),
    cell: (row) =>
      row.indexSizeBytes === null
        ? t("common.unavailable")
        : formatStorage(row.indexSizeBytes),
    // The total is only right when every row loaded.
    footer: rows.some((r) => r.indexSizeBytes === null)
      ? t("common.unavailable")
      : formatStorage(sum(rows, (r) => r.indexSizeBytes ?? 0)),
  },
  {
    key: "messages",
    header: t("usage.columns.messages"),
    cell: (row) => formatNumber(row.messages),
    footer: formatNumber(sum(rows, (r) => r.messages)),
  },
];

type UsageTabProps = {
  rows: UsageRow[];
  /** Null when the plan numbers failed to load. */
  quota: UsageQuota | null;
  /** Set when the chatbot list could not load. */
  loadError: OverviewLoadError | null;
};

/** "Usage and quota" tab: account-wide plan usage, then usage per chatbot. */
export function UsageTab({ rows, quota, loadError }: UsageTabProps) {
  const t = useTranslations("analytics");
  const router = useRouter();

  if (loadError) {
    return <AnalyticsError reason={loadError} onRetry={() => router.refresh()} />;
  }

  return (
    <>
      {quota ? (
        <QuotaCards quota={quota} />
      ) : (
        <PartCard title={t("usage.planUsage")}>
          <PartFailed retrying={false} onRetry={() => router.refresh()} />
        </PartCard>
      )}

      <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
        <h2 className="text-s1 text-ink">{t("usage.byChatbot")}</h2>
        <p className="text-p3 text-ink-secondary">{t("usage.byChatbotSubtitle")}</p>
        <DataTable
          className="mt-4"
          caption={t("usage.byChatbot")}
          columns={columns(rows, t)}
          rows={rows}
          rowKey={(row) => row.id}
          emptyText={t("common.noChatbots")}
        />
      </section>
    </>
  );
}

function QuotaCards({ quota }: { quota: UsageQuota }) {
  const t = useTranslations("analytics.usage");
  const remainingBots = Math.max(0, quota.maxBots - quota.botCount);
  // Bytes, formatted the way the table below formats them. Dividing by a
  // gigabyte and rounding to one decimal showed every account under ~50 MB as
  // a flat "0", so a real 1.4 MB of documents read as empty.
  const freeBytes = Math.max(0, quota.maxStorageBytes - quota.storageUsedBytes);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <QuotaCard
        title={t("chatbots")}
        icon={MessageSquare}
        tone="accent"
        used={quota.botCount}
        quota={quota.maxBots}
        usedLabel={String(quota.botCount)}
        quotaLabel={t("botsQuota", { max: quota.maxBots })}
        note={t("remaining", { count: remainingBots })}
        meter="segments"
      />
      <QuotaCard
        title={t("storage")}
        icon={FileText}
        tone="info"
        used={quota.storageUsedBytes}
        quota={quota.maxStorageBytes}
        usedLabel={formatStorage(quota.storageUsedBytes)}
        quotaLabel={`/ ${formatStorage(quota.maxStorageBytes)}`}
        note={t("free", { value: formatStorage(freeBytes) })}
        meter="bar"
      />
    </div>
  );
}
