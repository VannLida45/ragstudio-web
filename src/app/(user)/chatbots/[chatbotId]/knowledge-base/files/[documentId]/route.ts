import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/api";
import { DOCUMENT_ID, sendFile } from "@/lib/file-proxy";
import { getDocumentFileAddress } from "@/services/document.service";

/**
 * The file of one of my documents, for the knowledge base preview. Signed in
 * only (the route guard covers /chatbots), and the Gateway checks that the
 * chatbot is mine. `?type=PDF` is the type the screen already knows, used
 * when the file itself does not say.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatbotId: string; documentId: string }> },
) {
  const { chatbotId, documentId } = await params;
  if (!DOCUMENT_ID.test(chatbotId) || !DOCUMENT_ID.test(documentId)) {
    return Response.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  try {
    const address = await getDocumentFileAddress(chatbotId, documentId);
    return sendFile(
      address,
      request.nextUrl.searchParams.get("type"),
      `document ${documentId}`,
    );
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    throw error;
  }
}
