import { ReviewChatbotSkeleton } from "@/features/moderation/components/review-chatbot-skeleton";

// Shown while the chatbot review loads on the server.
export default function Loading() {
  return <ReviewChatbotSkeleton />;
}
