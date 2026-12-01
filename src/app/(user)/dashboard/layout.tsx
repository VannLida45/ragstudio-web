import { QueryProvider } from "@/components/layout/query-provider";

// The dashboard loads new numbers in the browser when a filter changes.
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
