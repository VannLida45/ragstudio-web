"use client";

import { ChevronDown, ChevronRight, Share2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { CHANNEL_INFO, CHANNEL_ORDER } from "@/constants/channels";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotChannel } from "@/types/chatbot";
import { buttonStyles, fieldStyles, labelStyles } from "../styles";
import { ChannelIcon } from "./channel-ui";

// Loading screen for the Channels page. Same layout as ChannelsScreen for
// what the address asks for: no chatbot yet, the overview of one chatbot,
// or the settings of its channels. Fixed text, labels, empty fields and
// buttons look real but are `inert`; values from the API are grey blocks.
// A client file, because it reads its text with useTranslations.

export function ChannelsSkeleton({
  hasChatbot,
  hasChannel,
}: {
  /** True when the address picks a chatbot (?chatbot=). */
  hasChatbot: boolean;
  /** True when it also picks a channel (?channel=), which opens the settings. */
  hasChannel: boolean;
}) {
  const t = useTranslations("channels");
  return (
    <div role="status" aria-label={t("loading")} aria-busy="true">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="mt-8 flex flex-col gap-8">
        <div>
          <h1 className="text-h3 text-ink">{t("title")}</h1>
          <p className="text-p2 text-ink-body mt-1">{t("description")}</p>
        </div>

        {/* The chatbot picker: the placeholder, or the picked name loading */}
        <div inert className="block w-full max-w-md">
          <span className={labelStyles}>{t("picker.label")}</span>
          <div className={cn(fieldStyles, "flex items-center justify-between gap-2")}>
            {hasChatbot ? (
              <SkeletonBlock className="h-4 w-40" />
            ) : (
              <span className="text-p3 text-ink-muted truncate">
                {t("picker.placeholder")}
              </span>
            )}
            <ChevronDown aria-hidden className="text-ink-secondary size-4" />
          </div>
        </div>

        {!hasChatbot ? (
          <NoChatbotSelected />
        ) : (
          <section className="flex flex-col gap-6">
            <div>
              <h2 className="text-s1 text-ink font-bold">{t("title")}</h2>
              <p className="text-p3 text-ink-body mt-1">
                {hasChannel ? t("manageText") : t("overviewText")}
              </p>
            </div>
            {hasChannel ? <SettingsSkeleton /> : <OverviewSkeleton />}
          </section>
        )}
      </div>
    </div>
  );
}

/** Same as the dashed box shown before a chatbot is picked. It has no data. */
function NoChatbotSelected() {
  const t = useTranslations("channels");
  return (
    <div className="rounded-card-sm border-line-dashed bg-card flex flex-col items-center border border-dashed px-6 py-16 text-center">
      <span
        aria-hidden
        className="rounded-small bg-inverse text-on-inverse flex size-16 items-center justify-center"
      >
        <Share2 className="size-6" />
      </span>
      <h2 className="text-s1 text-ink mt-6 font-bold">{t("empty.title")}</h2>
      <p className="text-p3 text-ink-body mt-2 max-w-md">{t("empty.text")}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-2">
        {CHANNEL_ORDER.map((channel) => (
          <li
            key={channel}
            className="rounded-pill bg-inverse text-on-inverse text-c2 flex items-center gap-2 py-1.5 pr-3.5 pl-1.5 font-bold"
          >
            <span className="bg-card text-ink-secondary text-c3 rounded-pill flex size-6 items-center justify-center">
              {CHANNEL_INFO[channel].initials}
            </span>
            {t(`names.${channel}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Same shape as ChannelsOverview: three counts, then one row per channel. */
function OverviewSkeleton() {
  const t = useTranslations("channels");
  const tCommon = useTranslations("common.actions");

  const stats = [
    t("overview.liveChannels"),
    t("overview.messagesThisWeek"),
    t("overview.needsAttention"),
  ];

  /** Same columns as ChannelsOverview: real channel names, the rest loading. */
  const columns: DataTableColumn<ChatbotChannel>[] = [
    {
      key: "channel",
      header: t("overview.columns.channel"),
      className: "w-3/5 whitespace-normal",
      cell: (channel) => (
        <div className="flex items-center gap-4">
          <ChannelIcon channel={channel} />
          <div className="min-w-0">
            <p className="text-s2 text-ink font-bold">{t(`names.${channel}`)}</p>
            <SkeletonBlock className="mt-1 h-3 w-56 max-w-full" />
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: t("overview.columns.status"),
      cell: () => <SkeletonBlock className="rounded-pill h-6 w-16" />,
    },
    {
      key: "messages",
      header: t("overview.columns.messages"),
      cell: () => (
        <div className="flex flex-col gap-1.5">
          <SkeletonBlock className="h-5 w-10" />
          <SkeletonBlock className="h-3 w-24" />
        </div>
      ),
    },
    {
      key: "lastActivity",
      header: t("overview.columns.lastActivity"),
      cell: () => <SkeletonBlock className="h-4 w-20" />,
    },
    {
      key: "open",
      header: <span className="sr-only">{tCommon("open")}</span>,
      className: "w-full text-right",
      cell: () => <ChevronRight aria-hidden className="text-ink-muted ml-auto size-5" />,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="@3xl:grid-cols-3 grid gap-4">
        {stats.map((label) => (
          <div key={label} className="rounded-card-sm border-line bg-card border p-6">
            <p className="text-p4 text-ink-body">{label}</p>
            <SkeletonBlock className="mt-2.5 h-7 w-12" />
            <SkeletonBlock className="mt-2.5 h-3 w-32" />
          </div>
        ))}
      </div>

      <DataTable
        caption={t("overview.caption")}
        columns={columns}
        rows={CHANNEL_ORDER}
        rowKey={(channel) => channel}
      />
    </div>
  );
}

/** Same shell as the three ChannelCards, open, with their settings loading. */
function SettingsSkeleton() {
  const t = useTranslations("channels.names");
  return (
    <div inert className="flex flex-col gap-6">
      {CHANNEL_ORDER.map((channel) => (
        <section
          key={channel}
          className="rounded-card-sm border-line bg-card border p-7"
        >
          <div className="flex items-start gap-4">
            <ChannelIcon channel={channel} />
            <div className="min-w-0 flex-1">
              <h3 className="text-s1 text-ink font-bold">{t(channel)}</h3>
              <SkeletonBlock className="mt-1 h-3 w-64 max-w-full" />
            </div>
            <div className="flex items-center gap-3">
              {/* The status comes from the data */}
              <SkeletonBlock className="rounded-pill h-6 w-16" />
              <span className="rounded-pill text-ink flex size-8 items-center justify-center">
                <ChevronDown aria-hidden className="size-5 rotate-180" />
              </span>
            </div>
          </div>

          <div className="pt-6">
            {channel === "LINK" && <LinkSettingsSkeleton />}
            {channel === "WIDGET" && <WidgetSettingsSkeleton />}
            {channel === "TELEGRAM" && <TelegramSettingsSkeleton />}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Same as the eyebrow title of a ChannelCard section. */
function SectionTitle({ children }: { children: string }) {
  return (
    <h4 className="text-eyebrow text-ink-secondary mb-4 font-bold tracking-widest uppercase">
      {children}
    </h4>
  );
}

/** A field with its real label and its saved value loading. */
function ValueField({ label }: { label: string }) {
  return (
    <div>
      <span className={labelStyles}>{label}</span>
      <div className={cn(fieldStyles, "flex items-center")}>
        <SkeletonBlock className="h-4 w-2/5" />
      </div>
    </div>
  );
}

/** Same as ColorSetting, with the saved colour loading. */
function ColorSkeleton({ label }: { label: string }) {
  return (
    <div>
      <p className={labelStyles}>{label}</p>
      <div className="flex items-center gap-3">
        <span className="rounded-small border-line bg-card border p-1">
          <SkeletonBlock className="rounded-xs h-6 w-9" />
        </span>
        <SkeletonBlock className="h-3 w-16" />
      </div>
    </div>
  );
}

/** Same as the top of PublicLinkCard. */
function LinkSettingsSkeleton() {
  const t = useTranslations("channels.link");
  return (
    <>
      <SectionTitle>{t("settings")}</SectionTitle>
      <div className="@2xl:grid-cols-2 grid gap-5">
        <ValueField label={t("pageTitle")} />
        <ValueField label={t("expiry")} />
      </div>
      <div className="mt-5">
        <ColorSkeleton label={t("themeColor")} />
      </div>
      <p className="text-c1 text-ink-muted mt-2">{t("brandingNote")}</p>
      {/* "Save link settings" or "Save and generate link" depends on the data */}
      <SkeletonBlock className="rounded-pill mt-6 h-12 w-48" />
    </>
  );
}

/** Same as the top of WebWidgetCard. */
function WidgetSettingsSkeleton() {
  const t = useTranslations("channels.widget");
  return (
    <>
      <SectionTitle>{t("settings")}</SectionTitle>
      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-56 flex-1">
          <ValueField label={t("title")} />
        </div>
        <div className="shrink-0">
          <ColorSkeleton label={t("primaryColor")} />
        </div>
      </div>
      <div className="mt-5">
        <label htmlFor="widget-domain-loading" className={labelStyles}>
          {t("allowedDomains")}
        </label>
        <div className="flex gap-2">
          <input
            id="widget-domain-loading"
            placeholder="example.com"
            className={fieldStyles}
          />
          <span className={cn(buttonStyles.outline, "inline-flex h-12 shrink-0 items-center")}>
            {t("addDomain")}
          </span>
        </div>
        {/* The saved domains */}
        <SkeletonBlock className="mt-2 h-10 w-full" />
      </div>
      {/* Its colour depends on whether there are saved domains */}
      <SkeletonBlock className="rounded-pill mt-6 h-12 w-64" />
    </>
  );
}

/** Same as the top of TelegramCard. Connect or Disconnect depends on the data. */
function TelegramSettingsSkeleton() {
  const t = useTranslations("channels.telegram");
  return (
    <>
      <SectionTitle>{t("settings")}</SectionTitle>
      <SkeletonBlock className="rounded-small h-11 w-full" />
      <div className="mt-5">
        <ValueField label={t("token")} />
      </div>
      <SkeletonBlock className="rounded-pill mt-5 h-12 w-32" />
    </>
  );
}
