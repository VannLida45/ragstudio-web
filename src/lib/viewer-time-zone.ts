// The viewer's time zone on the server, from the cookie the browser sets.
// Server side only.

import { cookies } from "next/headers";
import { FALLBACK_TIME_ZONE, TIME_ZONE_COOKIE } from "@/constants/time";
import { isTimeZone } from "./zone-day";

/** "Asia/Phnom_Penh", or UTC when the browser has not saved its time zone yet. */
export async function getViewerTimeZone() {
  const saved = (await cookies()).get(TIME_ZONE_COOKIE)?.value;
  return saved && isTimeZone(saved) ? saved : FALLBACK_TIME_ZONE;
}
