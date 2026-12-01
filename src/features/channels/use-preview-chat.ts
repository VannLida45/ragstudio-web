"use client";

import { useCallback, useMemo } from "react";
import type { GuestChatEngine } from "@/features/guest-chat/hooks";
import { usePlaygroundChat } from "@/features/playground/hooks";
import type { GuestMessage } from "@/types/guest-chat";
import type { PlaygroundChatbot } from "@/types/playground";

/**
 * The widget preview's chat: the owner's Playground, shaped like a guest chat
 * so the real widget panel can show it. It works before the widget has its
 * code, a domain or is switched on, so the owner can try it here first. The
 * messages count as Playground in analytics; a test answer is never rated or
 * reported, so those actions do nothing.
 */
export function usePreviewChat(
  chatbot: PlaygroundChatbot | null,
): GuestChatEngine {
  const { messages, pending, send, reset, stop } = usePlaygroundChat(chatbot);

  const asGuest = useMemo<GuestMessage[]>(
    () =>
      messages.map((message) =>
        message.role === "user"
          ? message
          : {
              id: message.id,
              role: "assistant",
              answer: {
                text: message.answer.text,
                streaming: message.answer.streaming,
                sources: message.answer.sources,
                messageId: null,
                details: message.answer.details,
                errorCode: message.answer.errorCode,
                status: message.answer.status,
                stopped: message.answer.stopped,
              },
              feedback: null,
              reported: false,
            },
      ),
    [messages],
  );

  const noop = useCallback(() => {}, []);

  return {
    messages: asGuest,
    pending,
    send,
    newChat: reset,
    rate: noop,
    markReported: noop,
    stop,
  };
}
