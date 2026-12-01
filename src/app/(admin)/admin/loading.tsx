import { PlatformOverviewSkeleton } from "@/features/platform-overview/components/platform-overview-skeleton";

// Shown while the Platform overview loads its numbers on the server.
// Child pages without their own loading.tsx would show this too, so each has one.
export default function Loading() {
  return <PlatformOverviewSkeleton />;
}
