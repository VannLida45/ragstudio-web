import type { NextRequest } from "next/server";
import { rateGuestAnswer } from "@/features/guest-chat/routes";

/** Helpful or not helpful on one answer. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; messageId: string }> },
) {
  const { slug, messageId } = await params;
  const { helpful } = (await request.json()) as { helpful?: boolean };
  return rateGuestAnswer(slug, messageId, helpful === true);
}
