import { NextResponse, type NextRequest } from "next/server";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { ApiError } from "@/lib/api";
import { getUnansweredQuestions } from "@/services/analytics.service";
import { getMyChatbots } from "@/services/chatbot.service";

// Used when the chatbot filter changes on the "All unanswered questions" page.
export async function GET(request: NextRequest) {
  const chatbotId =
    request.nextUrl.searchParams.get("chatbotId") ?? ALL_CHATBOTS;

  try {
    const chatbots = await getMyChatbots();
    return NextResponse.json(await getUnansweredQuestions(chatbotId, chatbots));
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
