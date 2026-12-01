"use client";

import { useSyncExternalStore } from "react";

// Public URL of this app, e.g. "https://app.ragstudio-kshrd.site".
// NEXT_PUBLIC_* values are fixed at build time, so DevOps sets it per environment.
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

const noChange = () => () => {};

/**
 * Origin guest links start with: NEXT_PUBLIC_APP_URL, or else the page's own origin.
 * Without the variable the server renders "" and the browser fills in its origin,
 * so the first render matches and hydration does not fail.
 */
export function useAppOrigin() {
  return useSyncExternalStore(
    noChange,
    () => APP_URL || window.location.origin,
    () => APP_URL,
  );
}
