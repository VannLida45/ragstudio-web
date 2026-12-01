import { MODERATION_FILTER_ALL, MODERATION_SORTS } from "@/constants/moderation";
import { ModerationList } from "@/features/moderation/components/moderation-list";
import {
  loadModerationSummary,
  loadReportedChatbots,
} from "@/features/moderation/load";
import type { ModerationQuery } from "@/features/moderation/types";
import { ApiError } from "@/lib/api";

export default async function Page() {
  const query: ModerationQuery = {
    sort: MODERATION_SORTS[0].value,
    status: MODERATION_FILTER_ALL,
    page: 0,
  };
  const [summary, data] = await Promise.all([
    loadModerationSummary(),
    // When the first page fails, the list asks again in the browser and shows the error.
    loadReportedChatbots(query).catch((error) => {
      if (error instanceof ApiError) return null;
      throw error;
    }),
  ]);

  return (
    <ModerationList
      summary={summary}
      initial={{
        query,
        data,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }}
    />
  );
}
