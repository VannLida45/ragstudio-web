import type { NextRequest } from "next/server";
import { reportGuestAnswer } from "@/features/guest-chat/routes";
import { EMBED_ORIGIN_HEADER } from "@/features/guest-chat/embedder";

/** Reports one answer. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ widgetKey: string; messageId: string }> },
) {
  const { widgetKey, messageId } = await params;
  return reportGuestAnswer(
    widgetKey,
    messageId,
    await request.json(),
    request.headers.get(EMBED_ORIGIN_HEADER),
  );
}
