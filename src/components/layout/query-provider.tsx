"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * TanStack Query for the screens that watch data change, such as the
 * knowledge base while documents are indexing.
 *
 * One client per browser tab: it is made in state, so a re-render never
 * throws the cache away. Only the layouts that need it use this provider.
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // The first page load comes from the server, so what is on screen
          // is fresh already.
          queries: { staleTime: 10_000, refetchOnWindowFocus: false },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
