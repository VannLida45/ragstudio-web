import type { NextRequest } from "next/server";
import { rateGuestAnswer } from "@/features/guest-chat/routes";
import { EMBED_ORIGIN_HEADER } from "@/features/guest-chat/embedder";

/** Helpful or not helpful on one answer. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ widgetKey: string; messageId: string }> },
) {
  const { widgetKey, messageId } = await params;
  const { helpful } = (await request.json()) as { helpful?: boolean };
  return rateGuestAnswer(
    widgetKey,
    messageId,
    helpful === true,
    request.headers.get(EMBED_ORIGIN_HEADER),
  );
}
