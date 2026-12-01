import type { NextRequest } from "next/server";
import { openGuestSource } from "@/features/guest-chat/routes";

/**
 * The file of a document cited in a public link answer. Public: no sign in.
 * `?page=N` asks for the cited page; `?type=PDF` is the type read from the
 * document name, used when the file itself does not say.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; documentId: string }> },
) {
  const { slug, documentId } = await params;
  const query = request.nextUrl.searchParams;
  const page = Number(query.get("page"));
  return openGuestSource(
    slug,
    documentId,
    Number.isInteger(page) && page > 0 ? page : null,
    query.get("type"),
  );
}
