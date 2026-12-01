"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  FileText,
  MessagesSquare,
  SquareActivity,
} from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { formatNumber, formatStorage, timeAgoParts } from "../format";
import { useActiveSessions, useAnalyticsOverview } from "../hooks";
import type { AnalyticsOverview } from "../types";
import {
  AnalyticsError,
  loadErrorOf,
  PartCard,
  PartFailed,
} from "./analytics-states";
import { ChannelBreakdown } from "./channel-breakdown";
import { LanguageBreakdown } from "./language-breakdown";
import { OverviewSkeleton } from "./dashboard-skeleton";
import { MessageTrendChart } from "./message-trend-chart";
import { StatBadge, StatCard } from "./stat-card";

type OverviewTabProps = {
  /** Chatbot picked in the filter, or ALL_CHATBOTS. */
  chatbotId: string;
  /** Numbers for all chatbots, loaded on the server with the page. */
  initialOverview: AnalyticsOverview | null;
};

/** "Overview" tab: summary cards, channel and language breakdowns, message trend. */
export function OverviewTab({ chatbotId, initialOverview }: OverviewTabProps) {
  const query = useAnalyticsOverview(chatbotId, {
    initialData:
      chatbotId === ALL_CHATBOTS ? (initialOverview ?? undefined) : undefined,
  });

  if (query.data) {
    return (
      <OverviewContent
        chatbotId={chatbotId}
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
  return <OverviewSkeleton />;
}

/**
 * " · Updated 5 min ago", for the note next to the chatbot filter.
 * Uses the same query as OverviewTab, so it does not load anything again.
 */
export function OverviewUpdatedNote({
  chatbotId,
  initialOverview,
}: OverviewTabProps) {
  const t = useTranslations("analytics.overview");
  const query = useAnalyticsOverview(chatbotId, {
    initialData:
      chatbotId === ALL_CHATBOTS ? (initialOverview ?? undefined) : undefined,
  });
  // The time is read only in the browser, so the server and browser HTML match.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!query.data || now === null) return null;
  const parts = timeAgoParts(query.data.updatedAt, now);
  // Under a minute: "just now". After that: "5 min ago", "2 hr ago", "3 days ago".
  const ago = parts
    ? t(`ago.${parts.unit}`, { count: parts.count })
    : t("justNow");
  return <> · {t("updated", { ago })}</>;
}

function OverviewContent({
  chatbotId,
  data,
  retrying,
  onRetry,
}: {
  chatbotId: string;
  data: AnalyticsOverview;
  retrying: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("analytics");
  const { messages, sessions, channels } = data;
  // Reloads on its own timer, so the card stays live without a page refresh.
  const activeNow = useActiveSessions(chatbotId, {
    count: sessions?.activeNow ?? null,
    loadedAt: data.updatedAt,
  }).data;
  const { storage } = data.knowledgeBase;
  const partFailed = <PartFailed retrying={retrying} onRetry={onRetry} />;

  return (
    <>
      <div className="motion-stagger grid gap-5 lg:grid-cols-3">
        {messages ? (
          <StatCard
            title={t("overview.totalMessages")}
            icon={MessagesSquare}
            tone="info"
            badge={<ChangeBadge percent={messages.changePercent} />}
            value={formatNumber(messages.total)}
            // Must match OVERVIEW_PERIODS.messageWeeks.
            unit={t("overview.last12Weeks")}
            details={[
              {
                label: t("overview.answered"),
                value: formatNumber(messages.answered),
              },
              {
                label: t("overview.unansweredReplies"),
                value: formatNumber(messages.unanswered),
              },
            ]}
          />
        ) : (
          <PartCard title={t("overview.totalMessages")}>{partFailed}</PartCard>
        )}
        {sessions ? (
          <StatCard
            title={t("overview.activeSessions")}
            icon={SquareActivity}
            tone="success"
            badge={
              <StatBadge>
                <span
                  className="bg-success rounded-pill size-1.5"
                  aria-hidden
                />
                {t("overview.live")}
              </StatBadge>
            }
            value={
              activeNow === undefined
                ? t("common.unavailable")
                : formatNumber(activeNow)
            }
            unit={t("overview.liveNow")}
            details={[
              {
                label: t("overview.sessions"),
                value:
                  sessions.total === null
                    ? t("common.unavailable")
                    : formatNumber(sessions.total),
              },
              {
                // SESSIONS_PERIOD is MONTH, so the label says "this month".
                label: t("overview.guestsThisMonth"),
                value: formatNumber(sessions.guests),
              },
            ]}
          />
        ) : (
          <PartCard title={t("overview.activeSessions")}>{partFailed}</PartCard>
        )}
        <StatCard
          title={t("overview.knowledgeBase")}
          icon={FileText}
          tone="accent"
          badge={
            data.knowledgeBase.allIndexed ? (
              <StatBadge>
                <Check className="size-3.5" aria-hidden />
                {t("overview.indexed")}
              </StatBadge>
            ) : undefined
          }
          value={formatNumber(data.knowledgeBase.documents)}
          unit={t("overview.documents")}
          details={[
            {
              // The API only has storage for the whole account, not per chatbot.
              label: t("overview.accountStorage"),
              // formatStorage, not gigabytes: an account holding a few MB
              // rounded to "0 GB" and looked empty.
              value: storage ? (
                <>
                  {formatStorage(storage.usedBytes)}{" "}
                  <span className="text-ink-muted">
                    / {formatStorage(storage.quotaBytes)}
                  </span>
                </>
              ) : (
                t("common.unavailable")
              ),
            },
            {
              label: t("overview.indexSize"),
              value:
                data.knowledgeBase.indexSizeBytes === null
                  ? t("common.unavailable")
                  : formatStorage(data.knowledgeBase.indexSizeBytes),
            },
          ]}
        />
      </div>

      {/* The two breakdowns side by side, then the trend across the full width. */}
      <div className="motion-stagger mt-5 grid gap-5 xl:grid-cols-2">
        {channels ? (
          <ChannelBreakdown channels={channels} />
        ) : (
          <PartCard title={t("overview.channelBreakdown")}>
            {partFailed}
          </PartCard>
        )}
        {data.languages ? (
          <LanguageBreakdown languages={data.languages} />
        ) : (
          <PartCard title={t("languageBreakdown.title")}>{partFailed}</PartCard>
        )}
      </div>

      <div className="motion-stagger mt-5">
        <MessageTrendChart trend={data.trend} unavailable={partFailed} />
      </div>
    </>
  );
}

/** Change compared with the same number of weeks before (OVERVIEW_PERIODS.messageWeeks). */
function ChangeBadge({ percent }: { percent: number | null }) {
  const t = useTranslations("analytics.overview");
  // The weeks before had no messages: nothing to compare with.
  if (percent === null) {
    return (
      <StatBadge>
        <span className="text-ink-secondary">{t("noComparison")}</span>
      </StatBadge>
    );
  }
  // No change: no arrow, in a neutral color.
  if (percent === 0) {
    return (
      <StatBadge>
        <span className="text-ink-secondary">0%</span>
      </StatBadge>
    );
  }
  if (percent < 0) {
    return (
      <StatBadge>
        <span className="text-danger-text inline-flex items-center gap-1">
          <ArrowDownRight className="size-3.5" aria-hidden />
          {percent}%
        </span>
      </StatBadge>
    );
  }
  return (
    <StatBadge>
      <ArrowUpRight className="size-3.5" aria-hidden />
      {percent}%
    </StatBadge>
  );
}
