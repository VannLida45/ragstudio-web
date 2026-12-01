// Turns the Keycloak device list into the rows of the "Active sessions" card.
import type { AccountSession, KeycloakDevice } from "@/features/account/types";

/**
 * The fixed words of a session row, in the UI language. session.ts fills it
 * from the "account.sessions" messages. This file has no imports, so the unit
 * tests can run it: without `text`, the rows are in English.
 */
export type SessionText = {
  /** UI language, used to write the date of an old session. */
  locale: string;
  activeNow: string;
  justNow: string;
  minutesAgo: (minutes: number) => string;
  hoursAgo: (hours: number) => string;
  /** "Chrome on Windows" */
  browserOn: (browser: string, os: string) => string;
  /** Used when Keycloak sends no browser name. */
  browser: string;
  computer: string;
  phoneOrTablet: string;
};

const ENGLISH_TEXT: SessionText = {
  locale: "en-US",
  activeNow: "Active now",
  justNow: "Just now",
  minutesAgo: (minutes) => `${minutes} min ago`,
  hoursAgo: (hours) => `${hours} h ago`,
  browserOn: (browser, os) => `${browser} on ${os}`,
  browser: "Browser",
  computer: "Computer",
  phoneOrTablet: "Phone or tablet",
};

/** "Chrome/131.0.0" → "Chrome". */
function browserName(browser: string, text: SessionText) {
  return browser.split("/")[0]?.trim() || text.browser;
}

/**
 * "Windows", "Mac OS X", "iOS". Keycloak sends "Other" when it can't tell.
 * The version is left out on purpose: browsers no longer send the real one
 * (Chrome on Windows 11 still says "Windows 10", every Mac says "10.15"), so
 * Keycloak would show a wrong number.
 */
function osName(device: KeycloakDevice) {
  if (!device.os || device.os === "Other") return "";
  return device.os;
}

/**
 * The device model ("iPhone", "Mac"). Keycloak sends "Other" for most
 * computers, so the kind of device is shown instead.
 */
function deviceName(device: KeycloakDevice, text: SessionText) {
  if (device.device && device.device !== "Other") return device.device;
  return device.mobile ? text.phoneOrTablet : text.computer;
}

/** "Active now", "Just now", "12 min ago", "3 h ago", or "Nov 5, 2026, 21:04". */
export function formatLastActive(
  lastAccessSeconds: number,
  current: boolean,
  now = Date.now(),
  text: SessionText = ENGLISH_TEXT,
) {
  if (current) return text.activeNow;
  const minutes = Math.floor((now - lastAccessSeconds * 1000) / 60_000);
  if (minutes < 1) return text.justNow;
  if (minutes < 60) return text.minutesAgo(minutes);
  if (minutes < 24 * 60) return text.hoursAgo(Math.floor(minutes / 60));
  return new Date(lastAccessSeconds * 1000).toLocaleString(text.locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * One row per Keycloak session. This device comes first, then the most
 * recent. Keycloak has no location, so the Location column shows the IP.
 */
export function toAccountSessions(
  devices: KeycloakDevice[],
  now = Date.now(),
  text: SessionText = ENGLISH_TEXT,
): AccountSession[] {
  const rows = devices.flatMap((device) =>
    device.sessions.map((session) => {
      const current = session.current === true;
      const os = osName(device);
      const browser = browserName(session.browser, text);
      return {
        id: session.id,
        name: os ? text.browserOn(browser, os) : browser,
        device: deviceName(device, text),
        kind: device.mobile ? ("mobile" as const) : ("desktop" as const),
        location: session.ipAddress,
        // The IP is already in the Location column.
        ip: "",
        lastActive: formatLastActive(session.lastAccess, current, now, text),
        current,
        lastAccess: session.lastAccess,
      };
    }),
  );
  rows.sort((a, b) => Number(b.current) - Number(a.current) || b.lastAccess - a.lastAccess);
  return rows.map(({ lastAccess: _lastAccess, ...row }) => row);
}
