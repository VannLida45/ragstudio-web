import { QueryProvider } from "@/components/layout/query-provider";

// The appeal table and its counts load on screen, so these pages need TanStack Query.
export default function AppealsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
