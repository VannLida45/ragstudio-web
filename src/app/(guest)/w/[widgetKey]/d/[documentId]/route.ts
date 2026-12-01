import type { NextRequest } from "next/server";
import { openGuestSource } from "@/features/guest-chat/routes";

/**
 * The file of a document cited in a widget answer. It opens in a new browser
 * tab. Public: no sign in. See the public link route for `page` and `type`.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ widgetKey: string; documentId: string }> },
) {
  const { widgetKey, documentId } = await params;
  const query = request.nextUrl.searchParams;
  const page = Number(query.get("page"));
  return openGuestSource(
    widgetKey,
    documentId,
    Number.isInteger(page) && page > 0 ? page : null,
    query.get("type"),
  );
}
