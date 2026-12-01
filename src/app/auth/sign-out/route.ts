import { NextResponse, type NextRequest } from "next/server";
import { auth, signOut } from "@/auth";
import { ADMIN_ROLE, ADMIN_SIGN_IN_URL, SIGN_IN_URL } from "@/constants/auth";
import { DEMO_SESSION_COOKIE, DEMO_URLS } from "@/constants/auth-demo";
import { isAuthDemo, readDemoSession } from "@/features/auth-demo/config";

/**
 * 303: the browser opens the page with GET (not POST again).
 * The path stays relative, so the browser stays on the public domain.
 * Do not build it from request.url: in Docker that is https://0.0.0.0:3000.
 */
function redirectTo(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

// "Sign out" button. POST only, so another site cannot sign the user out
// with a simple link. The Keycloak session is ended in src/auth.ts (events.signOut).
export async function POST(request: NextRequest) {
  // demo mode (default, AUTH_UI not "keycloak"): end the demo session, back to the demo sign-in page
  if (isAuthDemo) {
    const isAdmin = readDemoSession(request.cookies)?.role === "admin";
    const response = redirectTo(
      isAdmin ? DEMO_URLS.adminSignIn : DEMO_URLS.signIn,
    );
    response.cookies.delete(DEMO_SESSION_COOKIE);
    return response;
  }

  // Admins go back to the admin sign-in page, everyone else to the normal one
  const session = await auth();
  const isAdmin = session?.user.roles.includes(ADMIN_ROLE) ?? false;

  await signOut({ redirect: false });
  // The Keycloak session is already ended, so the sign-in page asks for the password.
  return redirectTo(isAdmin ? ADMIN_SIGN_IN_URL : SIGN_IN_URL);
}
