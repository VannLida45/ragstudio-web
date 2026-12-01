"use client";

import { useState } from "react";

/**
 * Copies text and reports `copied` for 2 seconds, so a button can say "Copied".
 * `copy()` resolves to false when the browser blocks the clipboard.
 */
export function useCopy() {
  const [copied, setCopied] = useState(false);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return true;
    } catch {
      return false;
    }
  }

  return { copied, copy };
}
