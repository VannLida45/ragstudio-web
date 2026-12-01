"use client";

import { useCallback, useRef, useState } from "react";
import { PLAYGROUND_ERROR_CODES } from "@/constants/playground";
import { useTranslations } from "@/i18n/client";
import type { PlaygroundChatbot, PlaygroundMessage } from "@/types/playground";
import { askPlayground } from "./stream";
import { localId } from "@/lib/local-id";

/**
 * One Playground test session.
 *
 * The answer is written into the message while it streams, so the owner reads
 * it as it arrives. `sessionId` comes back with the first answer and is sent
 * with every question after it, so the chatbot keeps the thread. Reset starts
 * a new session; nothing is saved in the browser.
 */
export function usePlaygroundChat(chatbot: PlaygroundChatbot | null) {
  const t = useTranslations("playground.errors");
  const [messages, setMessages] = useState<PlaygroundMessage[]>([]);
  const [pending, setPending] = useState(false);
  // The answer being streamed, so Stop can end it.
  const controller = useRef<AbortController | null>(null);
  const sessionId = useRef<string | null>(null);
  // Answers from an old session (before reset or bot change) are ignored.
  const session = useRef(0);

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!chatbot || !text || pending) return;

      const current = session.current;
      const answerId = localId();
      const started = Date.now();

      setMessages((m) => [
        ...m,
        { id: localId(), role: "user", text },
        {
          id: answerId,
          role: "assistant",
          answer: {
            text: "",
            question: text,
            streaming: true,
            sources: [],
            model: chatbot.model,
            latencyMs: 0,
          },
        },
      ]);
      setPending(true);
      const abort = new AbortController();
      controller.current = abort;

      /** Writes into the answer being streamed, and nothing else. */
      const update = (
        change: (answer: PlaygroundMessage) => PlaygroundMessage,
      ) =>
        setMessages((m) =>
          m.map((message) =>
            message.id === answerId ? change(message) : message,
          ),
        );

      try {
        const result = await askPlayground(
          {
            chatbotId: chatbot.id,
            sessionId: sessionId.current,
            question: text,
          },
          (token) => {
            if (session.current !== current) return;
            update((message) =>
              message.role === "assistant"
                ? {
                    ...message,
                    answer: {
                      ...message.answer,
                      text: message.answer.text + token,
                    },
                  }
                : message,
            );
          },
          (status) => {
            if (session.current !== current) return;
            update((message) =>
              message.role === "assistant"
                ? { ...message, answer: { ...message.answer, status } }
                : message,
            );
          },
          abort.signal,
        );

        if (session.current !== current) return;
        if (result.stopped) {
          update((message) =>
            message.role === "assistant"
              ? {
                  ...message,
                  answer: {
                    ...message.answer,
                    streaming: false,
                    stopped: true,
                  },
                }
              : message,
          );
          return;
        }
        sessionId.current = result.sessionId;
        // The owner sees a friendly sentence; the code stays in the console (F12).
        if (result.errorCode) console.warn("Answer failed:", result.errorCode);
        // Never show the code itself: a code without its own text gets the
        // general message.
        const known = PLAYGROUND_ERROR_CODES.find(
          (code) => code === result.errorCode,
        );

        update((message) =>
          message.role === "assistant"
            ? {
                ...message,
                answer: {
                  ...message.answer,
                  streaming: false,
                  latencyMs: Date.now() - started,
                  sources: result.sources,
                  details: result.details,
                  errorCode: result.errorCode,
                  text: result.errorCode
                    ? t(known ?? "fallback")
                    : message.answer.text,
                },
              }
            : message,
        );
      } finally {
        if (controller.current === abort) controller.current = null;
        if (session.current === current) setPending(false);
      }
    },
    [chatbot, pending, t],
  );

  /** Ends the answer being written; what arrived so far stays. */
  const stop = useCallback(() => controller.current?.abort(), []);

  const reset = useCallback(() => {
    controller.current?.abort();
    session.current++;
    sessionId.current = null;
    setMessages([]);
    setPending(false);
  }, []);

  return { messages, pending, send, reset, stop };
}
