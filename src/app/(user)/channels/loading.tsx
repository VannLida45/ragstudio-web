"use client";

import { useSearchParams } from "next/navigation";
import { ChannelsSkeleton } from "@/features/channels/components/channels-skeleton";

// Shown while the Channels page loads the chatbots and their channels.
// A client file only to read `?chatbot=` and `?channel=`, so the skeleton
// matches the view that opens.
export default function Loading() {
  const params = useSearchParams();
  const hasChatbot = Boolean(params.get("chatbot"));
  return (
    <ChannelsSkeleton
      hasChatbot={hasChatbot}
      hasChannel={hasChatbot && Boolean(params.get("channel"))}
    />
  );
}
