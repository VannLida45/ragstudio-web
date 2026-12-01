import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { auth, signIn } from "@/auth";
import {
  AFTER_SIGN_IN_URL,
  AUTH_ERROR_URL,
  RETURN_TO_PARAM,
  USER_PROVIDER_ID,
} from "@/constants/auth";
import { DEMO_URLS } from "@/constants/auth-demo";
import { isAuthDemo } from "@/features/auth-demo/config";

// "Sign in" button: opens the Keycloak sign-in page.
// The route guard adds ?next=/page so the user comes back to that page.
//
// Auth.js also sends a failed return from Keycloak here, with ?error=
// (`pages.signIn` in src/auth.ts). This happens when two tabs finish the same
// sign in, for example after verifying the email in a new tab: the first tab
// arrives second and its one-time check is already used.
export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get(RETURN_TO_PARAM);
  const error = request.nextUrl.searchParams.get("error");

  if (error && !isAuthDemo) {
    // Signed in by the other tab: go where a new sign in goes.
    if (await auth()) redirect(AFTER_SIGN_IN_URL);
    // Not signed in: stop on the error page. Never start sign in again here,
    // or a real problem would send the browser back and forth forever.
    redirect(`${AUTH_ERROR_URL}?error=${encodeURIComponent(error)}`);
  }

  // demo mode (default, AUTH_UI not "keycloak"): the demo Sign In page in this app instead of Keycloak
  if (isAuthDemo) {
    redirect(
      next
        ? `${DEMO_URLS.signIn}?${RETURN_TO_PARAM}=${encodeURIComponent(next)}`
        : DEMO_URLS.signIn,
    );
  }

  const redirectTo = next
    ? `${AFTER_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(next)}`
    : AFTER_SIGN_IN_URL;

  await signIn(USER_PROVIDER_ID, { redirectTo });
}
