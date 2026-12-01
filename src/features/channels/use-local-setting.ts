"use client";

import { useEffect, useState } from "react";

/**
 * A channel setting the API cannot store yet, kept in this browser.
 *
 * The page title and the colours have no field on the channel endpoints, so
 * they are remembered per browser until the backend has them. That means they
 * are **not** shared: another device, a teammate, and the guest page itself
 * never see them. Everything that matters to guests goes through the API.
 *
 * Reading happens after the first render, so the server and the browser draw
 * the same thing and React does not report a mismatch.
 */
export function useLocalSetting(key: string, fallback: string) {
  const [value, setValue] = useState(fallback);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved !== null) setValue(saved);
    } catch {
      // Private window, or storage switched off: the fallback is fine.
    }
  }, [key]);

  function save(next: string) {
    setValue(next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // Not saving is better than breaking the screen.
    }
  }

  return [value, save] as const;
}
