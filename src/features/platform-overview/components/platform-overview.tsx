import { getViewerTimeZone } from "@/lib/viewer-time-zone";
import { getAdminCards } from "@/services/admin-analytics.service";
import { PageHeader } from "@/components/layout/page-header";
import { getReportedChatbotCount } from "@/services/admin-chat.service";
import { getLlmCardModels } from "../llm-card-models";
import { getMonitoring, orNull } from "../monitoring";
import { AttentionCards } from "./attention-cards";
import { ChannelActivityCard } from "./channel-activity-card";
import { LlmStatusCard } from "./llm-status-card";
import { OverviewStats } from "./overview-stats";
import { SessionsCard } from "./sessions-card";

/** Admin "Platform overview": the numbers an admin checks first. */
export async function PlatformOverview() {
  const timeZone = await getViewerTimeZone();
  const [cards, reportedChatbots, monitoring, { models, defaults }] =
    await Promise.all([
      orNull(getAdminCards(timeZone)),
      orNull(getReportedChatbotCount()),
      getMonitoring(),
      getLlmCardModels(),
    ]);

  return (
    <div>
      <PageHeader
        title="Platform overview"
        description="Users, chatbots, platform messages, open reports and pending appeals."
      />

      <div className="mt-8 flex flex-col gap-5">
        <OverviewStats cards={cards} />
        <AttentionCards
          openReports={cards?.openReports ?? null}
          reportedChatbots={reportedChatbots}
          pendingAppeals={cards?.pendingAppeals ?? null}
        />
        <div className="motion-stagger grid gap-5 xl:grid-cols-3">
          <SessionsCard sessions={monitoring.sessions} />
          <ChannelActivityCard today={monitoring.today} week={monitoring.week} />
          <LlmStatusCard llm={monitoring.llm} models={models} defaults={defaults} />
        </div>
      </div>
    </div>
  );
}
