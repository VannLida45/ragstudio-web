import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type {
  DocumentPage,
  DocumentResponse,
} from "@/features/knowledge-base/types";
import { api, ApiError } from "@/lib/api";
import { getDocuments } from "@/services/document.service";

/**
 * The documents of one chatbot, for the hook that watches indexing.
 *
 * The browser never calls the Gateway itself, so it asks this route and this
 * route makes the one call it knows.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ chatbotId: string }> },
) {
  const { chatbotId } = await params;
  try {
    return NextResponse.json<DocumentPage>(await getDocuments(chatbotId));
  } catch (error) {
    return problem(error);
  }
}

/**
 * Uploads one file. A server action takes 1 MB by default and a document may
 * be 20 MB, so the upload goes through here.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatbotId: string }> },
) {
  const { chatbotId } = await params;

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  // A new FormData, so only the field the API expects is forwarded.
  const upload = new FormData();
  upload.append("file", file);

  try {
    return NextResponse.json<DocumentResponse>(
      await api.post(`/api/knowledge/chatbots/${chatbotId}/documents`, upload),
    );
  } catch (error) {
    return problem(error);
  }
}

/**
 * The failure as JSON with an error code, for every failure. Throwing here
 * would answer with Next.js's own 500 page, which the browser cannot read, so
 * the screen could only say "something went wrong".
 */
function problem(error: unknown) {
  if (error instanceof ApiError) {
    console.error(`[upload] refused: ${error.status} ${error.errorCode}`);
    return NextResponse.json(
      { errorCode: error.errorCode },
      { status: error.status },
    );
  }
  console.error("[upload] failed:", error);
  return NextResponse.json({ errorCode: "INTERNAL_ERROR" }, { status: 500 });
}
