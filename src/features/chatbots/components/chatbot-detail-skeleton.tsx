"use client";

import {
  ArrowRight,
  CircleArrowLeft,
  Cpu,
  FileText,
  Globe,
  Link as LinkIcon,
  MessageCircleQuestionMark,
  MessageSquareText,
  MoreHorizontal,
  Play,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { CHANNEL_ORDER } from "@/constants/channels";
import { ChannelIcon } from "@/features/channels/components/channel-ui";
import { ConfigurationSkeleton } from "@/features/configuration/components/configuration-skeleton";
import { KnowledgeBaseSkeleton } from "@/features/knowledge-base/components/knowledge-base-skeleton";
import { useTranslations } from "@/i18n/client";
import type { Translator } from "@/i18n/translator";
import { cn } from "@/lib/utils";

// Loading screens for one chatbot. The whole screen (bot header, tab bar and
// the open tab) shows while the chatbot layout loads; the Overview part alone
// shows under the real header while the Overview tab loads. Buttons and
// switches look real but are `inert`; only data is grey.
// A client file only to read the texts in the user's language.

/** Same tabs as ChatbotTabs. */
const TABS = [
  { key: "overview", label: "overview" },
  { key: "knowledge-base", label: "knowledgeBase" },
  { key: "configuration", label: "configuration" },
] as const;

export type ChatbotTabKey = (typeof TABS)[number]["key"];

/** Same chips as the bot header, in the same order and colours. */
const HEADER_CHIPS = [
  { icon: Cpu, label: "chatModel", tone: "bg-info-tint text-info-text" },
  { icon: Globe, label: "language", tone: "bg-accent-tint text-accent" },
  { icon: MessageSquareText, label: "tone", tone: "bg-success-tint text-success-text" },
  { icon: FileText, label: "knowledgeBase", tone: "bg-warning-tint text-warning-text" },
  { icon: LinkIcon, label: "channels", tone: "bg-danger-tint text-danger-text" },
] as const;

/**
 * The whole chatbot screen. `tab` is the open tab, or null for a page that
 * is not in the tab bar (then only the header and tab bar show).
 */
export function ChatbotDetailSkeleton({ tab }: { tab: ChatbotTabKey | null }) {
  const t = useTranslations("chatbots");

  return (
    <div
      role="status"
      aria-label={t("loading.chatbot")}
      aria-busy="true"
      className="flex flex-1 flex-col"
    >
      <PageHeader
        title={t("page.title")}
        description={t("page.description")}
      />

      <div className="mt-6 flex flex-1 flex-col space-y-6">
        {/* Same as ChatbotBreadcrumb, with the name still loading */}
        <div className="text-p4 flex items-center gap-2">
          <span className="text-ink-secondary flex items-center gap-2">
            <CircleArrowLeft aria-hidden className="size-4" />
            {t("page.title")}
          </span>
          <span aria-hidden className="text-ink-muted">
            /
          </span>
          <SkeletonBlock className="h-4 w-32" />
        </div>

        <HeaderSkeleton />

        {/* Same look as the real tab bar. Not clickable while loading. */}
        <div className="border-line flex gap-8 overflow-x-auto border-b">
          {TABS.map((item) => (
            <span
              key={item.key}
              className={cn(
                "text-p1 -mb-px shrink-0 border-b-2 pb-3",
                item.key === tab
                  ? "border-line-strong text-ink font-bold"
                  : "text-ink-secondary border-transparent",
              )}
            >
              {t(`tabs.${item.label}`)}
            </span>
          ))}
        </div>

        {tab === "overview" && <OverviewContent />}
        {tab === "knowledge-base" && <KnowledgeBaseSkeleton />}
        {tab === "configuration" && <ConfigurationSkeleton />}
      </div>
    </div>
  );
}

/** Only the Overview tab, under the real header and tab bar. */
export function ChatbotOverviewSkeleton() {
  const t = useTranslations("chatbots.loading");

  return (
    <div role="status" aria-label={t("overview")} aria-busy="true">
      <OverviewContent />
    </div>
  );
}

/** Same shape as ChatbotDetailHeader. */
function HeaderSkeleton() {
  const t = useTranslations("chatbots.header");

  return (
    <section className="rounded-card border-line bg-card shadow-subtle border p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <SkeletonBlock className="rounded-small my-1 h-8 w-56" />
            <SkeletonBlock className="rounded-pill h-7 w-20" />
          </div>
          <SkeletonBlock className="mt-2.5 h-4 w-80 max-w-full" />
          <SkeletonBlock className="mt-3 h-3 w-56" />
        </div>

        {/* Status action (Publish, Pause or Resume comes from the data, so it
            stays grey), Open Playground, more actions */}
        <div inert className="flex shrink-0 items-center gap-3">
          <SkeletonBlock className="rounded-pill h-11 w-28" />
          <Button className="bg-inverse text-on-inverse rounded-pill h-11 gap-2 px-5">
            <Play aria-hidden className="size-4" />
            {t("openPlayground")}
          </Button>
          <button
            type="button"
            aria-label={t("moreActions")}
            className="rounded-pill border-line text-ink-secondary flex size-11 items-center justify-center border"
          >
            <MoreHorizontal aria-hidden className="size-4" />
          </button>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {HEADER_CHIPS.map(({ icon: Icon, label, tone }) => (
          <div
            key={label}
            className="rounded-small border-line flex min-w-0 items-center gap-3 border px-4 py-3"
          >
            <span
              className={cn(
                "rounded-small flex size-10 shrink-0 items-center justify-center",
                tone,
              )}
            >
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="min-w-0">
              <dt className="text-c1 text-ink-secondary">{t(label)}</dt>
              <dd className="py-0.5">
                <SkeletonBlock className="h-4 w-24 max-w-full" />
              </dd>
            </span>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- Overview tab ---------- */

const OVERVIEW_STATS = [
  { icon: MessageSquareText, tone: "text-info-text", label: "messages" },
  { icon: FileText, tone: "text-accent", label: "documentsReady" },
  { icon: LinkIcon, tone: "text-success", label: "channels" },
  { icon: MessageCircleQuestionMark, tone: "text-warning", label: "unanswered" },
] as const;

/** Same lines between the cells as OverviewStats. */
const STAT_DIVIDER = [
  "",
  "border-t @xl:border-t-0 @xl:border-l",
  "border-t @xl:border-l-0 @4xl:border-t-0 @4xl:border-l",
  "border-t @xl:border-l @4xl:border-t-0",
];

/** Same rows as the Configuration card on the Overview. */
const CONFIG_ROWS = [
  "chatModel",
  "embeddingModel",
  "tone",
  "answerLength",
  "formatting",
  "language",
  "temperature",
  "topKSearch",
  "maxResponse",
  "maxContext",
  "chunking",
  "starterQuestions",
] as const;

const DOCUMENT_ROWS = [0, 1, 2];

/** Same columns as the Knowledge base card on the Overview. */
const documentColumns = (
  t: Translator<"chatbots.overview.knowledgeBase">,
): DataTableColumn<number>[] => [
  {
    key: "name",
    header: t("name"),
    className: "w-full max-w-0",
    cell: () => <SkeletonBlock className="h-4 w-48 max-w-full" />,
  },
  { key: "type", header: t("type"), cell: () => <SkeletonBlock className="h-4 w-10" /> },
  { key: "size", header: t("size"), cell: () => <SkeletonBlock className="h-4 w-14" /> },
  { key: "chunks", header: t("chunks"), cell: () => <SkeletonBlock className="h-4 w-8" /> },
  {
    key: "status",
    header: t("status"),
    cell: () => <SkeletonBlock className="rounded-pill h-5 w-16" />,
  },
];

function OverviewContent() {
  const t = useTranslations("chatbots");
  const tDocs = useTranslations("chatbots.overview.knowledgeBase");

  return (
    <div className="space-y-6">
      <Card className="py-0">
        <dl className="@xl:grid-cols-2 @4xl:grid-cols-4 grid grid-cols-1">
          {OVERVIEW_STATS.map(({ icon: Icon, tone, label }, index) => (
            <div key={label} className={cn("border-line p-7", STAT_DIVIDER[index])}>
              <dt className="text-p4 text-ink-body flex items-center gap-2">
                <Icon aria-hidden className={cn("size-4", tone)} />
                {t(`overview.stats.${label}`)}
              </dt>
              <dd className="mt-3 py-1">
                <SkeletonBlock className="rounded-small h-10 w-20" />
              </dd>
              <SkeletonBlock className="mt-1.5 h-3 w-28" />
            </div>
          ))}
        </dl>
      </Card>

      {/* The real grid is 1.6 : 1; five columns split 3 : 2 come close. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="min-w-0 space-y-6 xl:col-span-3">
          <MessagesCardSkeleton />

          <Card>
            <CardHeader>
              <h2 className="text-s1 text-ink">{tDocs("title")}</h2>
              <CardAction>
                <CardLinkText>{tDocs("manage")}</CardLinkText>
              </CardAction>
            </CardHeader>
            <CardContent className="mt-5">
              <DataTable
                columns={documentColumns(tDocs)}
                rows={DOCUMENT_ROWS}
                rowKey={String}
                caption={tDocs("caption")}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-s1 text-ink">{t("overview.starter.title")}</h2>
              <CardAction>
                <CardLinkText>{t("overview.starter.edit")}</CardLinkText>
              </CardAction>
            </CardHeader>
            <CardContent className="mt-5">
              <div className="flex flex-wrap gap-2">
                {["w-56", "w-44", "w-64", "w-48"].map((width) => (
                  <SkeletonBlock
                    key={width}
                    className={cn("rounded-pill h-10 max-w-full", width)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6 xl:col-span-2">
          <Card>
            <CardHeader>
              {/* "Channels · n of 3 connected": the count is still loading */}
              <SkeletonBlock className="my-1 h-5 w-52" />
              <CardAction>
                <CardLinkText>{t("overview.channels.manage")}</CardLinkText>
              </CardAction>
            </CardHeader>
            <CardContent className="mt-5 space-y-3">
              {CHANNEL_ORDER.map((channel) => (
                <div
                  key={channel}
                  className="rounded-small border-line flex items-center gap-4 border p-4"
                >
                  <ChannelIcon channel={channel} tone="subtle" iconSet="overview" />
                  <div className="min-w-0 flex-1">
                    <p className="text-s2 text-ink font-bold">
                      {t(`channelName.${channel}`)}
                    </p>
                    <SkeletonBlock className="mt-1 h-3 w-32 max-w-full" />
                  </div>
                  <SkeletonBlock className="rounded-pill h-5 w-20 shrink-0" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-s1 text-ink">{t("overview.config.title")}</h2>
              <CardAction>
                <CardLinkText>{t("overview.config.edit")}</CardLinkText>
              </CardAction>
            </CardHeader>
            <CardContent className="mt-4">
              <dl>
                {CONFIG_ROWS.map((label) => (
                  <div
                    key={label}
                    className="border-line flex items-center justify-between gap-4 border-b py-3.5 last:border-b-0"
                  >
                    <dt className="text-p4 text-ink-body">
                      {t(`overview.config.${label}`)}
                    </dt>
                    <dd>
                      <SkeletonBlock className="h-4 w-24" />
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {/* Same as DangerZoneCard; its text names the chatbot */}
          <section className="rounded-card border-danger-text/20 bg-danger-tint border p-7">
            <h2 className="text-s1 text-danger-text">{t("dangerZone.title")}</h2>
            <div className="mt-3 flex flex-col gap-2 py-1">
              <SkeletonBlock className="bg-card h-3.5 w-full" />
              <SkeletonBlock className="bg-card h-3.5 w-11/12" />
              <SkeletonBlock className="bg-card h-3.5 w-3/5" />
            </div>
            <div inert>
              <Button variant="destructive" className="rounded-pill mt-5 h-11 gap-2 px-5">
                <Trash2 aria-hidden className="size-4" />
                {t("actions.delete")}
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Same ranges as MessagesChartCard. */
const RANGES = ["7d", "14d", "30d"] as const;

/** Same shape as MessagesChartCard: title, range switch, totals, chart. */
function MessagesCardSkeleton() {
  const t = useTranslations("chatbots.messagesCard");

  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">{t("title")}</h2>
        <SkeletonBlock className="h-3 w-40" />
        <CardAction>
          {/* Same look as the subtle Segmented range switch, 14d picked */}
          <div
            inert
            className="rounded-input bg-subtle inline-flex h-8 items-center gap-1 p-1"
          >
            {RANGES.map((range) => (
              <span
                key={range}
                className={cn(
                  "rounded-small text-p4 flex h-full items-center px-3",
                  range === "14d"
                    ? "bg-card text-ink shadow-subtle font-bold"
                    : "text-ink-secondary",
                )}
              >
                {t(`range.${range}`)}
              </span>
            ))}
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <SkeletonBlock className="rounded-small h-12 w-24" />
              <SkeletonBlock className="rounded-pill h-5 w-16" />
            </div>
            <SkeletonBlock className="mt-2 h-3 w-48" />
          </div>

          <dl className="flex gap-8">
            {(["avgPerDay", "peak", "today"] as const).map((label) => (
              <div key={label}>
                <dt className="text-c1 text-ink-secondary">{t(label)}</dt>
                <dd className="mt-1 py-0.5">
                  <SkeletonBlock className="h-4 w-14" />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <SkeletonBlock className="rounded-small mt-8 h-56 w-full" />
      </CardContent>
    </Card>
  );
}

/** Looks like the "Label →" link in a card header, but is not a link yet. */
function CardLinkText({ children }: { children: string }) {
  return (
    <span className="text-p4 text-ink flex shrink-0 items-center gap-1.5">
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </span>
  );
}
