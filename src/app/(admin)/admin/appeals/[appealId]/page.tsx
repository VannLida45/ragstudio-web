import { notFound } from "next/navigation";
import { ADMIN_APPEAL_SCREEN_COPY } from "@/constants/appeals";
import { AdminAppealsPage } from "@/features/appeals/components/admin/admin-appeals-page";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { loadAppeal } from "@/features/appeals/load";
import { ApiError } from "@/lib/api";
import type { AdminAppeal } from "@/types/appeal";

// The appeal list with the detail drawer already open, so an appeal has its own link.
export default async function Page({
  params,
}: {
  params: Promise<{ appealId: string }>;
}) {
  const { appealId } = await params;

  let appeal: AdminAppeal;
  try {
    appeal = await loadAppeal(appealId);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // 400: the id is not a UUID. 404: no such appeal.
    if (error.status === 404 || error.status === 400) notFound();
    return (
      <ChatbotLoadError
        errorCode={error.errorCode}
        status={error.status}
        title={ADMIN_APPEAL_SCREEN_COPY.loadTitle}
        retryHref={`/admin/appeals/${appealId}`}
      />
    );
  }

  return <AdminAppealsPage initialAppeal={appeal} />;
}
