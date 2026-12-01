import { AdminAppealsSkeleton } from "@/features/appeals/components/admin/admin-appeals-skeleton";

// Shown while the first page of appeals and the counts load on the server.
export default function Loading() {
  return <AdminAppealsSkeleton />;
}
