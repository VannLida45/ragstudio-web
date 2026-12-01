import { ModerationListSkeleton } from "@/features/moderation/components/moderation-list-skeleton";

// Shown while the moderation numbers and the first table page load on the server.
export default function Loading() {
  return <ModerationListSkeleton />;
}
