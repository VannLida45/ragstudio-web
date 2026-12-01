import type { NextRequest } from "next/server";
import { openGuestSession } from "@/features/guest-chat/routes";
import { EMBED_ORIGIN_HEADER } from "@/features/guest-chat/embedder";

/** Opens a guest chat for this link. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ widgetKey: string }> },
) {
  const { widgetKey } = await params;
  const { guestId } = (await request.json().catch(() => ({}))) as {
    guestId?: string;
  };
  return openGuestSession(
    widgetKey,
    guestId ?? null,
    request.headers.get(EMBED_ORIGIN_HEADER),
  );
}
