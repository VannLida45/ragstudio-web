"use client";

import { useEffect, useState } from "react";

/** How often the channels screen checks the clock again, in ms (expiry badges). */
const TICK = 30_000;

/** Current time in ms, starting from the server's `initial` so the first render matches. */
export function useNow(initial: number) {
  const [now, setNow] = useState(initial);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK);
    return () => clearInterval(timer);
  }, []);

  return now;
}
