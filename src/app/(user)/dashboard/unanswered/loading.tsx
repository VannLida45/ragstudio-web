import { UnansweredSkeleton } from "@/features/analytics/components/unanswered-skeleton";

// Shown while "All unanswered questions" loads. Without it the dashboard's
// own loading file would show the dashboard skeleton here.
export default function Loading() {
  return <UnansweredSkeleton />;
}
