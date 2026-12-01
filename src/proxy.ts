import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import {
  ACCOUNT_URL,
  ADMIN_HOME_URL,
  ADMIN_SIGN_IN_URL,
  ADMIN_ROLE,
  PUBLIC_PATHS,
  RETURN_TO_PARAM,
  ROUTE_GUARD_ENABLED,
  SESSION_END_REASON_PARAM,
  SESSION_EXPIRED_URL,
  SIGN_IN_URL,
  USER_HOME_URL,
} from "@/constants/auth";
import { DEMO_PATH, DEMO_URLS } from "@/constants/auth-demo";
import { isAuthDemo, readDemoSession } from "@/features/auth-demo/config";

/** True for "/" and for each public path and the pages under it. */
function isPublicPage(pathname: string) {
  return (
    pathname === "/" ||
    PUBLIC_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  );
}

/**
 * /admin and every page under it, and our admin routes under /api/admin
 * (such as a user's photo). Without the /api/admin part, an admin who loads
 * one of those routes is sent to /admin and gets a page instead of the data.
 */
function isAdminPage(pathname: string) {
  return [ADMIN_HOME_URL, `/api${ADMIN_HOME_URL}`].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * Admins only use the admin area, so user pages send them to /admin.
 * /account stays open: its page sends admins to their Security settings.
 */
function isUserOnlyPage(pathname: string) {
  return (
    !isPublicPage(pathname) &&
    !isAdminPage(pathname) &&
    pathname !== ACCOUNT_URL &&
    !pathname.startsWith(`${ACCOUNT_URL}/`)
  );
}

/** Signed out: go to the sign-in page, then come back to this page. */
function signInRedirect(request: NextRequest, signInPath: string) {
  const { pathname, search } = request.nextUrl;
  const signInUrl = new URL(signInPath, request.nextUrl);
  signInUrl.searchParams.set(RETURN_TO_PARAM, pathname + search);
  return NextResponse.redirect(signInUrl);
}

/** /admin is for admins only, and user pages are for users only. */
function roleRedirect(request: NextRequest, isAdmin: boolean) {
  const { pathname } = request.nextUrl;
  if (isAdminPage(pathname) && !isAdmin) {
    return NextResponse.redirect(new URL(USER_HOME_URL, request.nextUrl));
  }
  if (isUserOnlyPage(pathname) && isAdmin) {
    return NextResponse.redirect(new URL(ADMIN_HOME_URL, request.nextUrl));
  }
  return NextResponse.next();
}

/**
 * Demo auth screens (demo mode (default, AUTH_UI not "keycloak")): same rules, but the session is the
 * demo cookie and signed-out visitors go to the demo sign-in pages.
 * Always on in demo mode, so the demo works like the real sign in.
 */
function demoGuard(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    isPublicPage(pathname) ||
    pathname === DEMO_PATH ||
    pathname.startsWith(`${DEMO_PATH}/`)
  ) {
    return NextResponse.next();
  }

  const session = readDemoSession(request.cookies);
  if (!session) {
    return signInRedirect(
      request,
      isAdminPage(pathname) ? DEMO_URLS.adminSignIn : DEMO_URLS.signIn,
    );
  }
  return roleRedirect(request, session.role === "admin");
}

// Route guard (Next.js 16 name for middleware.ts).
// Every page needs sign in, except the public pages above.
export async function proxy(request: NextRequest) {
  if (isAuthDemo) return demoGuard(request);

  // OFF: every page is open and Auth.js is not called at all,
  // so the app also runs without the Keycloak .env values.
  if (!ROUTE_GUARD_ENABLED) return NextResponse.next();

  const { pathname } = request.nextUrl;

  // TODO (api mode): for /w/<widgetKey>, read the widget's allowed domains from the Gateway
  // and set Content-Security-Policy "frame-ancestors <domains>" on the response here
  // ('none' when the lookup fails or the widget is off). That header is the real block.
  // Use isOriginAllowed / domainMatches from features/channels/domains.ts so the rules match.
  // Mock mode only has a demo check in the browser (features/guest-chat/components/widget-domain-gate.tsx).
  if (isPublicPage(pathname)) return NextResponse.next();

  return guardSignedIn(request, { params: Promise.resolve({}) });
}

/**
 * The Auth.js wrapper, not a plain `await auth()`: only the wrapper saves the
 * session cookie when the jwt callback renews the tokens (src/auth.ts).
 */
const guardSignedIn = auth((request) => {
  const { pathname, search } = request.nextUrl;
  const session = request.auth;

  // Keycloak ended this sign-in (logged out from another device, or expired).
  // The page explains why. Its Sign in button starts a new sign-in.
  if (session?.sessionEnded) {
    const endedUrl = new URL(SESSION_EXPIRED_URL, request.nextUrl);
    endedUrl.searchParams.set(SESSION_END_REASON_PARAM, session.sessionEnded);
    endedUrl.searchParams.set(RETURN_TO_PARAM, pathname + search);
    return NextResponse.redirect(endedUrl);
  }

  // Signed out: go to Keycloak sign in (the admin one for /admin pages)
  if (!session) {
    return signInRedirect(
      request,
      isAdminPage(pathname) ? ADMIN_SIGN_IN_URL : SIGN_IN_URL,
    );
  }

  return roleRedirect(request, session.user.roles.includes(ADMIN_ROLE));
});

export const config = {
  // All pages. Skips Next.js build files and files with an extension
  // (images, icons, fonts in public/), so they always load.
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
