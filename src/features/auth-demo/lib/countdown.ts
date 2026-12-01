"use client";

// Copied from the Keycloak theme (src/login/lib/countdown.ts).
import { useEffect, useState } from "react";

/** 75 → "01:15" */
export function formatSeconds(seconds: number) {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/** Sign-in lock: seconds left (updated once a second) and a function to start a lock. */
export function useLock(initialSeconds = 0) {
  const [lockedUntil, setLockedUntil] = useState(() =>
    initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : 0,
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (lockedUntil <= now) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [lockedUntil, now]);

  const startLock = (seconds: number) => {
    setNow(Date.now());
    setLockedUntil(Date.now() + seconds * 1000);
  };

  return {
    lockLeft: Math.max(0, Math.ceil((lockedUntil - now) / 1000)),
    startLock,
  };
}

/** Seconds left, counting down once a second from `seconds` to 0. */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return left;
}
