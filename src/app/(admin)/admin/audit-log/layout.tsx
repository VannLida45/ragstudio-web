import { QueryProvider } from "@/components/layout/query-provider";

// The log list loads new pages on screen, so this page needs TanStack Query.
export default function AuditLogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
