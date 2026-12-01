import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { MODEL_NOT_AVAILABLE } from "@/constants/chatbot";
import type { PlaygroundChatbot } from "@/types/playground";
import { ApiError } from "@/lib/api";
import { getChatbot } from "@/services/chatbot.service";
import { getModels } from "@/services/model.service";

/**
 * One chatbot as the Playground needs it: its name, its status, the name of
 * its chat model, its starter questions and the source visibility it saved.
 *
 * The picker only loads this for the chatbot being tested, so switching
 * chatbots costs one call instead of one per chatbot on every page load.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ chatbotId: string }> },
) {
  const { chatbotId } = await params;

  try {
    const [chatbot, models] = await Promise.all([
      getChatbot(chatbotId),
      getModels(),
    ]);

    return NextResponse.json<PlaygroundChatbot>({
      id: chatbot.id,
      name: chatbot.name,
      status: chatbot.status,
      model:
        models.chat.find((model) => model.id === chatbot.config.chatModelId)
          ?.name ?? MODEL_NOT_AVAILABLE,
      starterQuestions: chatbot.starterQuestions,
      // The playground uses the saved settings, so it shows sources the same
      // way the channels do.
      sourceVisibility: chatbot.config.sourceVisibility,
      maxContextTokens: chatbot.config.maxContextTokens,
    });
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
