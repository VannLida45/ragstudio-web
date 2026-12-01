import { ChatbotOverviewSkeleton } from "@/features/chatbots/components/chatbot-detail-skeleton";

// Shown under the bot header and tab bar while the Overview tab loads.
// Knowledge base and Configuration have their own loading files.
export default function Loading() {
  return <ChatbotOverviewSkeleton />;
}
