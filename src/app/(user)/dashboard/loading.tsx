"use client";

import { useSearchParams } from "next/navigation";
import { DashboardSkeleton } from "@/features/analytics/components/dashboard-skeleton";

// Shown while the dashboard loads its first numbers on the server.
// A client file only to read `?tab=`, so the skeleton matches the tab that opens.
export default function Loading() {
  const tab = useSearchParams().get("tab");
  return <DashboardSkeleton tab={tab} />;
}
