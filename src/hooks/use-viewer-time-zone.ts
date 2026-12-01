"use client";

import { useSyncExternalStore } from "react";

// The time zone never changes while the page is open, so there is nothing to subscribe to.
const subscribeNever = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * The time zone of the viewer's computer. While the page hydrates it is
 * `serverTimeZone` (the one the server used), so the first render matches the
 * HTML from the server; then it switches to the browser's.
 */
export function useViewerTimeZone(serverTimeZone: string) {
  return useSyncExternalStore(subscribeNever, browserTimeZone, () => serverTimeZone);
}
