"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FEEDBACK_TIMEOUT } from "@/constants/channels";

export type FeedbackMessage = { tone: "success" | "danger"; text: string };

/** The message shown after an action. `show()` replaces it and hides it again after a few seconds. */
export function useFeedback() {
  const [message, setMessage] = useState<FeedbackMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((next: FeedbackMessage) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), FEEDBACK_TIMEOUT);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { message, show };
}
