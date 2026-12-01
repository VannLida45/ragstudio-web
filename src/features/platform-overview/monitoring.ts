// Loads the 3 monitoring cards (Overview and Audit log). Server side only.

import { ApiError } from "@/lib/api";
import {
  getAdminChannels,
  getLlmHealth,
} from "@/services/admin-analytics.service";
import { getViewerTimeZone } from "@/lib/viewer-time-zone";
import { zoneToday } from "@/lib/zone-day";
import { getLiveSessions } from "@/services/admin-chat.service";
import { utcDay } from "./format";
import type { Monitoring } from "./types";

/**
 * The result of a call, or null when the API refused it, so one failed card
 * does not break the page. Any other error is thrown again, because Next.js
 * uses its own errors to find out that a page must render on each request.
 */
export async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export async function getMonitoring(): Promise<Monitoring> {
  // Days are in the viewer's time zone, which the API is told. `to` is included.
  const timeZone = await getViewerTimeZone();
  const now = zoneToday(new Date(), timeZone);
  const [sessions, today, week, weekBefore, llm] = await Promise.all([
    orNull(getLiveSessions()),
    orNull(getAdminChannels(utcDay(now), utcDay(now), timeZone)),
    orNull(getAdminChannels(utcDay(now, 6), utcDay(now), timeZone)),
    orNull(getAdminChannels(utcDay(now, 13), utcDay(now, 7), timeZone)),
    orNull(getLlmHealth()),
  ]);

  return {
    sessions,
    today: today?.channels ?? null,
    week:
      week && weekBefore
        ? { current: week.channels, previous: weekBefore.channels }
        : null,
    llm,
  };
}
