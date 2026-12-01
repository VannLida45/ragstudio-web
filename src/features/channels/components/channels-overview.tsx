"use client";

import { Card } from "@heroui/react";
import { ChevronRight } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { CHANNEL_ORDER } from "@/constants/channels";
import { formatNumber } from "@/features/analytics/format";
import { useLocale, useTranslations } from "@/i18n/client";
import type { Translator } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import type { ChatbotChannel, ChatbotStatus } from "@/types/chatbot";
import { formatDay, formatDayMonth } from "../format";
import {
  ATTENTION_STATES,
  linkState,
  telegramState,
  widgetState,
  type ChannelState,
} from "../status";
import { chatbotOfflineNote } from "../text";
import type { ChatbotChannels } from "../types";
import { ChannelIcon, ChannelStateStatus } from "./channel-ui";

type Row = {
  channel: ChatbotChannel;
  subtitle: string;
  error: string | null;
  state: ChannelState;
  messages: number;
  messagesNote: string;
  /** Green when the note is a growth number. */
  messagesNoteGood: boolean;
  lastActivityAt: string | null;
};

/** Note under the message count when guests cannot chat, or null to keep the channel's own note. */
function blockedNote(
  t: Translator<"channels">,
  state: ChannelState,
  chatbotStatus: ChatbotStatus,
) {
  if (state === "EXPIRED") return t("overview.linkExpired");
  if (state === "BOT_OFFLINE") return chatbotOfflineNote(t, chatbotStatus);
  return null;
}

/** "+12% vs last week" / "-3% vs last week". */
function deltaNote(t: Translator<"channels">, percent: number) {
  return t("overview.vsLastWeek", {
    delta: `${percent >= 0 ? "+" : ""}${percent}`,
  });
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Last activity in the channels table: a relative time while it is fresh
 * ("2 min ago"), the date once it is older than a day ("Oct 6, 2026").
 * `now` is a parameter so the server and the browser render the same text.
 */
function lastSeen(
  t: Translator<"channels">,
  locale: string,
  iso: string | null,
  now: number,
) {
  if (!iso) return t("lastSeen.never");

  const passed = now - Date.parse(iso);
  if (passed < MINUTE) return t("lastSeen.justNow");
  if (passed < HOUR) {
    return t("lastSeen.minutes", { count: Math.floor(passed / MINUTE) });
  }
  if (passed < DAY) {
    return t("lastSeen.hours", { count: Math.floor(passed / HOUR) });
  }
  return formatDay(iso, locale);
}

function toRows(
  t: Translator<"channels">,
  locale: string,
  channels: ChatbotChannels,
  chatbotStatus: ChatbotStatus,
  now: number,
): Record<ChatbotChannel, Row> {
  const { link, widget, telegram } = channels;
  const linkNow = linkState(link, chatbotStatus, now);
  const widgetNow = widgetState(widget, chatbotStatus);
  const telegramNow = telegramState(telegram, chatbotStatus);

  return {
    LINK: {
      channel: "LINK",
      subtitle: t("summary.LINK"),
      error: null,
      state: linkNow,
      messages: link.messagesThisWeek,
      messagesNote:
        blockedNote(t, linkNow, chatbotStatus) ??
        (linkNow === "LIVE"
          ? deltaNote(t, link.deltaPercent)
          : link.slug
            ? t("overview.linkOff")
            : t("overview.noLink")),
      messagesNoteGood: linkNow === "LIVE" && link.deltaPercent > 0,
      lastActivityAt: link.lastActivityAt,
    },
    WIDGET: {
      channel: "WIDGET",
      subtitle: t("summary.WIDGET", {
        site: widget.domains[0] ?? t("summary.yourWebsite"),
      }),
      error: null,
      state: widgetNow,
      messages: widget.messagesThisWeek,
      messagesNote:
        blockedNote(t, widgetNow, chatbotStatus) ??
        (widgetNow === "LIVE" ? t("overview.thisWeek") : t("overview.widgetOff")),
      messagesNoteGood: false,
      lastActivityAt: widget.lastActivityAt,
    },
    TELEGRAM: {
      channel: "TELEGRAM",
      subtitle: telegram.botUsername ?? t("overview.notConnected"),
      error: telegramNow === "ERROR" ? telegram.error : null,
      state: telegramNow,
      messages: telegram.messagesThisWeek,
      messagesNote:
        blockedNote(t, telegramNow, chatbotStatus) ??
        (telegramNow === "ERROR" && telegram.stoppedAt
          ? t("overview.stoppedReceiving", {
              date: formatDayMonth(telegram.stoppedAt, locale),
            })
          : telegramNow === "LIVE"
            ? t("overview.thisWeek")
            : t("overview.notConnected")),
      messagesNoteGood: false,
      lastActivityAt: telegram.lastActivityAt,
    },
  };
}

/** Three stat cards and one table row per channel. A row opens that channel's settings. */
export function ChannelsOverview({
  channels,
  chatbotStatus,
  now,
  onOpen,
}: {
  channels: ChatbotChannels;
  chatbotStatus: ChatbotStatus;
  now: number;
  onOpen: (channel: ChatbotChannel) => void;
}) {
  const t = useTranslations("channels");
  const tCommon = useTranslations("common.actions");
  const locale = useLocale();
  const rows = toRows(t, locale, channels, chatbotStatus, now);
  const list = CHANNEL_ORDER.map((channel) => rows[channel]);
  const live = list.filter((row) => row.state === "LIVE").length;
  const total = list.reduce((sum, row) => sum + row.messages, 0);
  const problems = list.filter((row) => ATTENTION_STATES.includes(row.state));

  const stats = [
    {
      label: t("overview.liveChannels"),
      value: formatNumber(live),
      note: t("overview.ofChannels", { count: list.length }),
      danger: false,
    },
    {
      label: t("overview.messagesThisWeek"),
      value: formatNumber(total),
      note: deltaNote(t, channels.deltaPercent),
      danger: false,
    },
    {
      label: t("overview.needsAttention"),
      value: formatNumber(problems.length),
      note:
        problems.length === 0
          ? t("overview.allFine")
          : problems
              .map((row) =>
                t("overview.attentionItem", {
                  name: t(`names.${row.channel}`),
                  // `problems` only holds the three states that need a fix.
                  reason: t(
                    `attention.${row.state as "EXPIRED" | "BOT_OFFLINE" | "ERROR"}`,
                  ),
                }),
              )
              .join(", "),
      danger: problems.length > 0,
    },
  ];

  const columns: DataTableColumn<Row>[] = [
    {
      key: "channel",
      header: t("overview.columns.channel"),
      className: "w-3/5 whitespace-normal",
      cell: (row) => (
        <div className="flex items-center gap-4">
          <ChannelIcon channel={row.channel} />
          <div className="min-w-0">
            <p className="text-s2 text-ink font-bold">{t(`names.${row.channel}`)}</p>
            <p className="text-c1 text-ink-secondary">{row.subtitle}</p>
            {row.error && <p className="text-c1 text-danger-text">{row.error}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: t("overview.columns.status"),
      cell: (row) => <ChannelStateStatus state={row.state} />,
    },
    {
      key: "messages",
      header: t("overview.columns.messages"),
      cell: (row) => (
        <>
          <p className="text-s2 text-ink font-bold">{formatNumber(row.messages)}</p>
          <p
            className={cn(
              "text-c1",
              row.messagesNoteGood ? "text-success-text" : "text-ink-secondary",
            )}
          >
            {row.messagesNote}
          </p>
        </>
      ),
    },
    {
      key: "lastActivity",
      header: t("overview.columns.lastActivity"),
      cell: (row) => lastSeen(t, locale, row.lastActivityAt, now),
    },
    {
      key: "open",
      header: <span className="sr-only">{tCommon("open")}</span>,
      className: "w-full text-right",
      cell: () => (
        <ChevronRight aria-hidden className="text-ink ml-auto size-5" />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 @3xl:grid-cols-3">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="rounded-card-sm border-line bg-card block gap-0 border p-6 shadow-none"
          >
            <p className="text-p4 text-ink-body">{stat.label}</p>
            <p className={cn("text-h4 mt-2 font-bold", stat.danger ? "text-danger-text" : "text-ink")}>
              {stat.value}
            </p>
            <p className="text-c1 text-ink-secondary mt-2">{stat.note}</p>
          </Card>
        ))}
      </div>

      <DataTable
        caption={t("overview.caption")}
        columns={columns}
        rows={list}
        rowKey={(row) => row.channel}
        onRowClick={(row) => onOpen(row.channel)}
      />
    </div>
  );
}
