import { QueryProvider } from "@/components/layout/query-provider";

// After Create, the summary watches the new documents being indexed, so this
// page needs TanStack Query.
export default function NewChatbotLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
