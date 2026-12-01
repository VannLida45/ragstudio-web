import { ALL_CHATBOTS } from "@/constants/analytics";
import { AnalyticsDashboard } from "@/features/analytics/components/analytics-dashboard";
import type {
  AnalyticsOverview,
  ChatbotOption,
  OverviewLoadError,
  UsageQuota,
  UsageRow,
} from "@/features/analytics/types";
import { ApiError } from "@/lib/api";
import {
  getAnalyticsOverview,
  getMyQuota,
  getDocumentSummaryByChatbot,
} from "@/services/analytics.service";
import type { DocumentSummary } from "@/features/analytics/types";
import { getMyChatbots } from "@/services/chatbot.service";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  // "Back" links from sub pages (e.g. all unanswered questions) open the tab they came from.
  const initialTab =
    tab === "answer-quality" || tab === "usage" ? tab : "overview";

  let chatbots: ChatbotOption[] = [];
  let usageRows: UsageRow[] = [];
  let initialOverview: AnalyticsOverview | null = null;
  let quota: UsageQuota | null = null;
  let loadError: OverviewLoadError | null = null;

  try {
    const myChatbots = await getMyChatbots();
    chatbots = myChatbots.map(({ id, name }) => ({ id, name }));
    let summaries: Map<string, DocumentSummary | null>;
    [initialOverview, quota, summaries] = await Promise.all([
      myChatbots.length > 0
        ? getAnalyticsOverview(ALL_CHATBOTS, myChatbots)
        : null,
      getMyQuota(),
      getDocumentSummaryByChatbot(myChatbots.map((bot) => bot.id)),
    ]);
    usageRows = myChatbots.map((bot) => {
      const summary = summaries.get(bot.id) ?? null;
      return {
        id: bot.id,
        name: bot.name,
        status: bot.status,
        documents: bot.readyDocumentCount,
        storageBytes: summary?.storageBytes ?? null,
        indexSizeBytes: summary?.indexSize ?? null,
        messages: bot.messageCount,
      };
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    loadError = error.status === 401 ? "sign-in" : "failed";
  }

  return (
    <AnalyticsDashboard
      initialTab={initialTab}
      chatbots={chatbots}
      initialOverview={initialOverview}
      usageRows={usageRows}
      quota={quota}
      loadError={loadError}
    />
  );
}
