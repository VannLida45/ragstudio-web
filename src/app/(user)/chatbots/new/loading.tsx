import { CreateChatbotSkeleton } from "@/features/chatbots/components/create-chatbot-skeleton";

// Shown while "Create chatbot" loads the models and the owner's chatbot names.
export default function Loading() {
  return <CreateChatbotSkeleton />;
}
