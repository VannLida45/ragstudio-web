// Time labels and names shared by the admin screens.

/**
 * Totals the backend still counts on UTC days: active users, and the chat
 * sessions of "today". Every other analytics number uses the viewer's time
 * zone (the `timezone` parameter, see CLAUDE.md).
 */
export const UTC_LABEL = "(UTC)";

/** Cookie with the viewer's time zone, so the server can send it to the analytics API. */
export const TIME_ZONE_COOKIE = "tz";

/** Used until the browser has saved its time zone in the cookie. */
export const FALLBACK_TIME_ZONE = "UTC";
