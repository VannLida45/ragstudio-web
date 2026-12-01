"use client";

import { InputOTP, REGEXP_ONLY_DIGITS } from "@heroui/react";

/**
 * One box per digit (6 for an authenticator code), built on HeroUI InputOTP.
 * Typing moves to the next box, Backspace goes back, pasting fills all boxes.
 */
export function CodeInput({
  length,
  value,
  onChange,
  label,
  autoFocus,
}: {
  length: number;
  value: string;
  onChange: (value: string) => void;
  /** Read by screen readers. */
  label: string;
  autoFocus?: boolean;
}) {
  return (
    <InputOTP
      maxLength={length}
      value={value}
      onChange={onChange}
      pattern={REGEXP_ONLY_DIGITS}
      aria-label={label}
      autoFocus={autoFocus}
    >
      <InputOTP.Group className="w-full gap-3">
        {Array.from({ length }, (_, i) => (
          <InputOTP.Slot
            key={i}
            index={i}
            className="rounded-input border-line bg-card text-ink data-[active=true]:border-line-strong *:text-h5 h-16 border font-mono shadow-none ring-0 hover:bg-card data-[active=true]:bg-card data-[filled=true]:bg-card"
          />
        ))}
      </InputOTP.Group>
    </InputOTP>
  );
}
