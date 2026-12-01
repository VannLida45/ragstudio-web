import { NextResponse, type NextRequest } from "next/server";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { ApiError } from "@/lib/api";
import { getAnalyticsOverview } from "@/services/analytics.service";
import { getMyChatbots } from "@/services/chatbot.service";

// Used when the chatbot filter changes on the Overview tab.
export async function GET(request: NextRequest) {
  const chatbotId =
    request.nextUrl.searchParams.get("chatbotId") ?? ALL_CHATBOTS;

  try {
    const chatbots = await getMyChatbots();
    return NextResponse.json(await getAnalyticsOverview(chatbotId, chatbots));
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
