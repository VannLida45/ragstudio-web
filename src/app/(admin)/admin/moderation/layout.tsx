import { QueryProvider } from "@/components/layout/query-provider";

// The reported chatbots table loads new pages on screen, so these pages need TanStack Query.
export default function ModerationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
