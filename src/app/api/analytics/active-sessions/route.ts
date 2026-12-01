import { NextResponse, type NextRequest } from "next/server";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { ApiError } from "@/lib/api";
import { getActiveSessionCount } from "@/services/analytics.service";
import { getMyChatbots } from "@/services/chatbot.service";

// The Overview tab calls this on a timer to keep "chatting right now" up to date.
export async function GET(request: NextRequest) {
  const chatbotId =
    request.nextUrl.searchParams.get("chatbotId") ?? ALL_CHATBOTS;

  try {
    const chatbots = await getMyChatbots();
    const activeSessions = await getActiveSessionCount(chatbotId, chatbots);
    return NextResponse.json({ activeSessions });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    throw error;
  }
}
