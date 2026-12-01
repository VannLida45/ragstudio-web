"use client";

import { useSearchParams } from "next/navigation";
import { PlaygroundSkeleton } from "@/features/playground/components/playground-skeleton";

// Shown while the Playground loads the chatbots (and the picked one).
// A client file only to read `?chatbot=`, so the skeleton matches the view.
export default function Loading() {
  const hasChatbot = Boolean(useSearchParams().get("chatbot"));
  return <PlaygroundSkeleton hasChatbot={hasChatbot} />;
}
