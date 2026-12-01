import type { NextRequest } from "next/server";
import { askGuestQuestion } from "@/features/guest-chat/routes";
import { EMBED_ORIGIN_HEADER } from "@/features/guest-chat/embedder";

/** Asks a question and streams the answer back. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ widgetKey: string }> },
) {
  const { widgetKey } = await params;
  return askGuestQuestion(
    widgetKey,
    await request.json(),
    request.headers.get(EMBED_ORIGIN_HEADER),
    request.signal,
  );
}
