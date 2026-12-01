import { notFound } from "next/navigation";
import { MODERATION_SCREEN_COPY } from "@/constants/moderation";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { ReviewChatbot } from "@/features/moderation/components/review-chatbot";
import { loadReview } from "@/features/moderation/load";
import type { ModerationReview } from "@/features/moderation/types";
import { ApiError } from "@/lib/api";

export default async function Page({
  params,
}: {
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;

  let review: ModerationReview;
  try {
    review = await loadReview(chatbotId);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // 400: the id is not a UUID. 404: no such chatbot.
    if (error.status === 404 || error.status === 400) notFound();
    return (
      <ChatbotLoadError
        errorCode={error.errorCode}
        status={error.status}
        title={MODERATION_SCREEN_COPY.reviewLoadTitle}
        retryHref={`/admin/moderation/${chatbotId}`}
      />
    );
  }

  return (
    <ReviewChatbot
      review={review}
      serverTimeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
    />
  );
}
