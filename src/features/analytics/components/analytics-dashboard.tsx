"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/i18n/client";
import { PageHeader } from "@/components/layout/page-header";
import { ALL_CHATBOTS, ANALYTICS_TABS } from "@/constants/analytics";
import type {
  AnalyticsOverview,
  ChatbotOption,
  OverviewLoadError,
  UsageQuota,
  UsageRow,
} from "../types";
import { AnalyticsError, ChatbotFilter } from "./analytics-states";
import { AnswerQualityTab } from "./answer-quality-tab";
import { OverviewTab, OverviewUpdatedNote } from "./overview-tab";
import { UsageTab } from "./usage-tab";

const tabs = ANALYTICS_TABS;

export type TabKey = (typeof tabs)[number]["key"];

type AnalyticsDashboardProps = {
  initialTab?: TabKey;
  chatbots: ChatbotOption[];
  initialOverview: AnalyticsOverview | null;
  /** Usage and quota tab: one row per chatbot, and the plan numbers (null if they failed). */
  usageRows: UsageRow[];
  quota: UsageQuota | null;
  /** Set when the page could not load its first data. */
  loadError: OverviewLoadError | null;
};

/** Owner analytics: page header, tab bar, then the content of the chosen tab. */
export function AnalyticsDashboard({
  initialTab = "overview",
  chatbots,
  initialOverview,
  usageRows,
  quota,
  loadError,
}: AnalyticsDashboardProps) {
  const t = useTranslations("analytics");
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>(initialTab);
  // One filter for the Overview and Answer quality tabs, kept when switching tabs.
  const [chatbotId, setChatbotId] = useState<string>(ALL_CHATBOTS);

  const descriptionKey = tabs.find((item) => item.key === tab)?.description;
  const description = descriptionKey && t(`descriptions.${descriptionKey}`);

  /** Overview and Answer quality need the chatbot list from the first load. */
  function chatbotTab(
    noteKey: "showingData" | "showingReports",
    content: React.ReactNode,
    noteExtra?: React.ReactNode,
  ) {
    if (loadError) {
      return (
        <AnalyticsError reason={loadError} onRetry={() => router.refresh()} />
      );
    }
    if (chatbots.length === 0) {
      return (
        <p className="text-p3 text-ink-secondary">{t("common.noChatbots")}</p>
      );
    }
    return (
      <>
        <ChatbotFilter
          chatbots={chatbots}
          chatbotId={chatbotId}
          onChange={setChatbotId}
          noteKey={noteKey}
          noteExtra={noteExtra}
        />
        {content}
      </>
    );
  }

  return (
    <div>
      <PageHeader title={t("title")} description={description} />

      <div
        role="tablist"
        aria-label={t("tabsLabel")}
        className="border-line mt-8 flex gap-8 overflow-x-auto border-b"
      >
        {tabs.map((item) => (
          <button
            key={item.key}
            id={`tab-${item.key}`}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            aria-controls={`panel-${item.key}`}
            onClick={() => setTab(item.key)}
            className={`text-p1 -mb-px shrink-0 border-b-2 pb-3 transition-colors ${
              tab === item.key
                ? "border-line-strong text-ink font-bold"
                : "text-ink-secondary hover:text-ink border-transparent"
            }`}
          >
            {t(`tabs.${item.key}`)}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="mt-7"
      >
        {tab === "overview" &&
          chatbotTab(
            "showingData",
            <OverviewTab
              chatbotId={chatbotId}
              initialOverview={initialOverview}
            />,
            <OverviewUpdatedNote
              chatbotId={chatbotId}
              initialOverview={initialOverview}
            />,
          )}

        {tab === "answer-quality" &&
          chatbotTab(
            "showingReports",
            <AnswerQualityTab chatbotId={chatbotId} />,
          )}

        {tab === "usage" && (
          <UsageTab rows={usageRows} quota={quota} loadError={loadError} />
        )}
      </div>
    </div>
  );
}
