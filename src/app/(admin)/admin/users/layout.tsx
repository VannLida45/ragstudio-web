import { QueryProvider } from "@/components/layout/query-provider";

// The users table loads new pages on screen, so these pages need TanStack Query.
export default function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
