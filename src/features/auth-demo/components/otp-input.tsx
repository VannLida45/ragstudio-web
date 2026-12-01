"use client";

import {
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";

// Copied from the Keycloak theme (src/login/components/otp-input.tsx).

/** Six boxes for a TOTP code. `onChange` gets the full code. */
export function OtpInput(props: {
  labelId: string;
  length?: number;
  error?: boolean;
  onChange?: (code: string) => void;
}) {
  const { labelId, length = 6, error, onChange } = props;
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const update = (next: string[]) => {
    setDigits(next);
    onChange?.(next.join(""));
  };

  const setDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    update(next);
    if (digit && index < length - 1) refs.current[index + 1]?.focus();
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0)
      refs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0)
      refs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < length - 1)
      refs.current[index + 1]?.focus();
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    update(Array.from({ length }, (_, i) => pasted[i] ?? ""));
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="mx-auto flex max-w-sm justify-center gap-1.5 sm:gap-2.5"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          // onInput, not onChange: typing the same digit again changes nothing,
          // so onChange would not run and the cursor would not move to the next box
          onInput={(e) => setDigit(index, e.currentTarget.value)}
          onChange={() => {}}
          onKeyDown={(e) => onKeyDown(index, e)}
          onPaste={onPaste}
          // Each box holds one digit, so select it: typing then replaces it
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={index === 0}
          maxLength={1}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={error ? true : undefined}
          className={cn(
            // Boxes shrink to fit narrow phones instead of overflowing the card
            "rounded-small bg-card text-s1 text-ink focus:border-line-strong sm:text-h5 aspect-square w-full max-w-14 min-w-0 flex-1 border text-center font-semibold outline-none transition-colors focus:border-2",
            error ? "border-danger" : "border-line",
          )}
        />
      ))}
    </div>
  );
}

/** Puts the cursor in the first box of an OtpInput (found by its label id). */
export function focusFirstCodeBox(labelId: string) {
  document
    .querySelector<HTMLInputElement>(`[aria-labelledby="${labelId}"] input`)
    ?.focus();
}
