"use client";

import { useLayoutEffect, useRef } from "react";
import {
  COMPOSER_MAX_LINES,
  MESSAGE_COUNTER_FROM,
  MESSAGE_MAX,
} from "@/constants/chat";
import { cn } from "@/lib/utils";

/** True when the question is longer than chat-service takes. */
export function isTooLong(text: string): boolean {
  return text.length > MESSAGE_MAX;
}

type ChatTextareaProps = Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "onChange" | "rows"
> & {
  value: string;
  onValueChange: (value: string) => void;
};

/**
 * The question box of every chat screen. It grows with the text up to seven
 * lines and then scrolls. Enter sends (through the form), Shift+Enter starts
 * a new line, and Enter while a Khmer or Korean keyboard is still composing
 * a letter only finishes the letter.
 */
export function ChatTextarea({
  value,
  onValueChange,
  className,
  onKeyDown,
  ...rest
}: ChatTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const style = getComputedStyle(box);
    const line = parseFloat(style.lineHeight) || 24;
    const padding =
      (parseFloat(style.paddingTop) || 0) +
      (parseFloat(style.paddingBottom) || 0);
    const max = line * COMPOSER_MAX_LINES + padding;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, max)}px`;
    box.style.overflowY = box.scrollHeight > max ? "auto" : "hidden";
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }
      }}
      className={cn(
        "min-w-0 flex-1 resize-none bg-transparent break-words outline-none [overflow-wrap:anywhere] disabled:cursor-not-allowed",
        className,
      )}
      {...rest}
    />
  );
}

/**
 * "1,912 / 2,000" once a question gets near the limit, red over it. Hidden
 * below 1,850 characters so a short question shows nothing. A small badge
 * above the question box at its top right: the composer's wrapper must be
 * `relative`.
 */
export function MessageCounter({ length }: { length: number }) {
  if (length < MESSAGE_COUNTER_FROM) return null;
  const over = length > MESSAGE_MAX;
  return (
    <span
      aria-live="polite"
      className={cn(
        "text-c1 tabular rounded-pill border-line bg-card shadow-subtle absolute -top-8 right-3 z-10 border px-2.5 py-0.5 whitespace-nowrap",
        over ? "text-danger-text font-bold" : "text-ink-secondary",
      )}
    >
      {length.toLocaleString("en-US")} / {MESSAGE_MAX.toLocaleString("en-US")}
    </span>
  );
}
