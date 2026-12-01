import { AdminAppealsSkeleton } from "@/features/appeals/components/admin/admin-appeals-skeleton";

// Shown while one appeal and the list behind it load. The detail drawer is open on this link.
export default function Loading() {
  return <AdminAppealsSkeleton withDrawer />;
}
