"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TIME_ZONE_COOKIE } from "@/constants/time";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Saves the browser's time zone in a cookie, so the server can count days in
 * it. On the first visit (or after a move to another time zone) the page then
 * loads again once with the right days. Shows nothing.
 */
export function TimeZoneCookie() {
  const router = useRouter();

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const saved = document.cookie
      .split("; ")
      .find((part) => part.startsWith(`${TIME_ZONE_COOKIE}=`))
      ?.slice(TIME_ZONE_COOKIE.length + 1);
    if (saved && decodeURIComponent(saved) === timeZone) return;
    document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(timeZone)}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
    router.refresh();
  }, [router]);

  return null;
}
