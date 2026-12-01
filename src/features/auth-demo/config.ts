// Server only. The switch between the real sign in (Keycloak) and the demo
// auth screens in this app (/demo/...).
//
// Demo sign in is the default (the app runs on mock data, see lib/api.ts):
// - Sign in / Sign up / Admin sign in open /demo/... instead of Keycloak
// - the route guard uses the demo session cookie instead of Auth.js
// Anyone can make a demo session, so only use it while the app shows mock data.
// AUTH_UI=keycloak turns the real Keycloak sign in back on.

import type { cookies } from "next/headers";
import { DEMO_SESSION_COOKIE, type DemoRole } from "@/constants/auth-demo";

export const isAuthDemo = process.env.AUTH_UI !== "keycloak";

/** AUTH_DEMO_MENU=off hides the "Demo · mock data" button (e.g. for screenshots). */
export const showDemoMenu = process.env.AUTH_DEMO_MENU !== "off";

export type DemoSession = { email: string; name: string; role: DemoRole };

type CookieStore = Pick<Awaited<ReturnType<typeof cookies>>, "get">;

/** The demo session from the cookie, or null when signed out (or broken). */
export function readDemoSession(cookieStore: CookieStore): DemoSession | null {
  const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as Partial<DemoSession>;
    if (!value.email || (value.role !== "user" && value.role !== "admin"))
      return null;
    return {
      email: value.email,
      name: value.name || value.email,
      role: value.role,
    };
  } catch {
    return null;
  }
}
