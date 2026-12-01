"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { KnowledgeSource } from "@/types/knowledge-base";
import type { DocumentPage } from "./types";
import { toKnowledgeSource } from "./types";

/** How often to ask again while a document is still being indexed. */
const INDEXING_POLL_MS = 5_000;

/** True while any document is waiting for the engine. */
function stillIndexing(documents: KnowledgeSource[]) {
  return documents.some(
    (document) =>
      document.status === "QUEUED" || document.status === "PROCESSING",
  );
}

/**
 * The documents of one chatbot, kept up to date while any of them is being
 * indexed. `initial` is the list the page already loaded on the server, so
 * nothing flashes empty and nothing is fetched twice.
 */
export function useDocuments(chatbotId: string, initial: KnowledgeSource[]) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["documents", chatbotId],
    initialData: initial,
    queryFn: async (): Promise<KnowledgeSource[]> => {
      const response = await fetch(`/api/chatbots/${chatbotId}/documents`);
      if (!response.ok) throw new Error(`HTTP_${response.status}`);
      const page = (await response.json()) as DocumentPage;
      return page.items.map(toKnowledgeSource);
    },
    // Asking again only matters while something is still being indexed.
    refetchInterval: (query) =>
      query.state.data && stillIndexing(query.state.data)
        ? INDEXING_POLL_MS
        : false,
  });

  return {
    documents: query.data,
    /** Asks again now, after an upload, a delete or an import. */
    refresh: () => client.invalidateQueries({ queryKey: ["documents", chatbotId] }),
  };
}
