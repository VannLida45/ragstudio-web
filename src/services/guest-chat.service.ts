// Guest chat calls (public link and widget). No sign in: /public/... paths.
// The older guest calls still live in features/guest-chat/routes.ts and move
// here when they are changed.

import { getRedirect } from "@/lib/api";

/**
 * Where the file of one cited document can be read.
 *
 * GET /public/chat/{publicToken}/sources/{documentId}?page=N answers 302, and
 * its Location is the file itself (a short-lived MinIO address). Errors:
 * 404 SOURCE_NOT_AVAILABLE (the chatbot does not share full documents) or
 * DOCUMENT_NOT_FOUND, 409 when the chatbot or channel is not available.
 */
export function getGuestSourceAddress(
  publicToken: string,
  documentId: string,
  page: number | null,
) {
  return getRedirect(
    `/public/chat/${encodeURIComponent(publicToken)}/sources/${encodeURIComponent(documentId)}`,
    { params: { page } },
  );
}
