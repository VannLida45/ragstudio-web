import { AuditLogSkeleton } from "@/features/audit-log/components/audit-log-skeleton";

// Shown while the monitoring cards and the first log page load on the server.
export default function Loading() {
  return <AuditLogSkeleton />;
}
