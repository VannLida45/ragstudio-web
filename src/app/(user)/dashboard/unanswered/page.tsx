import { getTranslations } from "@/i18n/server";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { PageHeader } from "@/components/layout/page-header";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { UnansweredQuestionsList } from "@/features/analytics/components/unanswered-questions-list";
import type {
  ChatbotOption,
  OverviewLoadError,
  UnansweredEntry,
} from "@/features/analytics/types";
import { ApiError } from "@/lib/api";
import { getUnansweredQuestions } from "@/services/analytics.service";
import { getMyChatbots } from "@/services/chatbot.service";

export default async function Page() {
  const t = await getTranslations("analytics");
  let chatbots: ChatbotOption[] = [];
  let initialEntries: UnansweredEntry[] | null = null;
  let loadError: OverviewLoadError | null = null;

  try {
    const myChatbots = await getMyChatbots();
    chatbots = myChatbots.map(({ id, name }) => ({ id, name }));
    if (myChatbots.length > 0) {
      initialEntries = await getUnansweredQuestions(ALL_CHATBOTS, myChatbots);
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    loadError = error.status === 401 ? "sign-in" : "failed";
  }

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("descriptions.bot")}
      />
      <div className="mt-8 flex flex-col gap-6">
        <AppBreadcrumb
          items={[
            {
              label: t("tabs.answer-quality"),
              href: "/dashboard?tab=answer-quality",
            },
            { label: t("unanswered.title") },
          ]}
        />
        <UnansweredQuestionsList
          chatbots={chatbots}
          initialEntries={initialEntries}
          loadError={loadError}
        />
      </div>
    </div>
  );
}
