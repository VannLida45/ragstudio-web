"use client";

import { intlLocale } from "@/i18n/locales";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { useLocale, useTranslations } from "@/i18n/client";
import { formatShortDate } from "../format";
import type { ChatbotSummary } from "../types";

type ChatbotTableProps = {
  rows: ChatbotSummary[];
  emptyText: string;
};

/** The list view: one row per chatbot. Sorting is done from the toolbar. */
export function ChatbotTable({ rows, emptyText }: ChatbotTableProps) {
  const router = useRouter();
  const t = useTranslations("chatbots.table");
  const tStatus = useTranslations("common.chatbotStatus");
  const locale = useLocale();
  const columns: DataTableColumn<ChatbotSummary>[] = [
    {
      key: "name",
      header: t("chatbot"),
      // No width: with table-fixed below, this column takes what the others leave.
      cell: (bot) => (
        <Link
          href={`/chatbots/${bot.id}`}
          className="group/row flex min-w-0 flex-col"
          // The row opens the chatbot too; stop it so one click is one visit.
          onClick={(event) => event.stopPropagation()}
        >
          <span className="text-p4 text-ink group-hover/row:text-accent truncate font-bold transition-colors">
            {bot.name}
          </span>
          <span className="text-c1 text-ink-secondary truncate">
            {bot.description}
          </span>
        </Link>
      ),
    },
    {
      key: "status",
      header: t("status"),
      className: "w-28",
      cell: (bot) => (
        <StatusPill tone={CHATBOT_STATUS_TONE[bot.status]}>
          {tStatus(bot.status)}
        </StatusPill>
      ),
    },
    {
      key: "knowledge",
      header: t("knowledgeBase"),
      className: "w-44",
      cell: (bot) => <KnowledgeBaseCell bot={bot} />,
    },
    {
      key: "channels",
      header: t("channels"),
      className: "w-48",
      cell: (bot) => <ChannelsCell bot={bot} />,
    },
    {
      key: "messages",
      header: t("messages"),
      className: "w-28 text-right",
      cell: (bot) => (
        <span className="tabular text-ink">
          {bot.messageCount.toLocaleString(intlLocale(locale))}
        </span>
      ),
    },
    {
      key: "created",
      header: t("created"),
      className: "w-32",
      cell: (bot) => (
        <span className="text-ink-secondary whitespace-nowrap">
          {formatShortDate(bot.createdAt, locale)}
        </span>
      ),
    },
    {
      key: "updated",
      header: t("updated"),
      className: "w-36",
      cell: (bot) => (
        <span className="text-ink-secondary whitespace-nowrap">
          {formatShortDate(bot.updatedAt, locale)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(bot) => bot.id}
      // Fixed layout so filtering or sorting never re-measures the columns:
      // the table keeps the same shape whatever rows are on screen.
      className="table-fixed min-w-4xl"
      caption={t("caption")}
      emptyText={emptyText}
      // The whole row opens the chatbot, not only its name.
      onRowClick={(bot) => router.push(`/chatbots/${bot.id}`)}
    />
  );
}

/**
 * How many documents are ready to answer from.
 *
 * The endpoint only counts the documents that finished indexing, so there is
 * nothing to show as progress: a chatbot either has documents to answer from
 * or it needs some.
 */
function KnowledgeBaseCell({ bot }: { bot: ChatbotSummary }) {
  const t = useTranslations("chatbots.table");
  const { readyDocumentCount } = bot;

  return (
    <p className="w-36 whitespace-nowrap">
      <span className="text-p4 text-ink font-bold">
        {t("docs", { count: readyDocumentCount })}
      </span>{" "}
      <span className="text-c1 text-ink-secondary">
        {readyDocumentCount > 0 ? t("ready") : t("addDocuments")}
      </span>
    </p>
  );
}

/** The connected channels as small chips, or "None". */
function ChannelsCell({ bot }: { bot: ChatbotSummary }) {
  const t = useTranslations("chatbots.table");
  const channels = bot.channels ?? [];

  if (channels.length === 0) {
    return (
      <span className="text-c1 text-ink-secondary">{t("noChannels")}</span>
    );
  }
  return (
    <ul className="flex flex-wrap gap-1">
      {channels.map((channel) => (
        <li
          key={channel}
          className="text-c1 text-ink bg-subtle rounded-md px-1.5 py-0.5 whitespace-nowrap"
        >
          {t(`channel_${channel}`)}
        </li>
      ))}
    </ul>
  );
}
