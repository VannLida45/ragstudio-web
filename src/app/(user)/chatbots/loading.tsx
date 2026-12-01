"use client";

import { usePathname } from "next/navigation";
import {
  ChatbotDetailSkeleton,
  type ChatbotTabKey,
} from "@/features/chatbots/components/chatbot-detail-skeleton";
import { ChatbotListSkeleton } from "@/features/chatbots/components/chatbot-list-skeleton";
import { CreateChatbotSkeleton } from "@/features/chatbots/components/create-chatbot-skeleton";

// Shown while the chatbot list loads, and while the layout of one chatbot
// (/chatbots/<id>/...) loads its header data: that layout waits too, and this
// is the nearest loading file above it. A client file only to read the
// address, so the skeleton matches the screen and tab that open.
export default function Loading() {
  const parts = usePathname().split("/").filter(Boolean);

  // ["chatbots"] is the list. "new" has its own loading file; this is a fallback.
  if (parts.length < 2) return <ChatbotListSkeleton />;
  if (parts[1] === "new") return <CreateChatbotSkeleton />;

  const page = parts[2];
  const tab: ChatbotTabKey | null =
    page === undefined
      ? "overview"
      : page === "knowledge-base" || page === "configuration"
        ? page
        : null;
  return <ChatbotDetailSkeleton tab={tab} />;
}
