import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { hasAdminClient, signIn } from "@/auth";
import {
  ADMIN_HOME_URL,
  ADMIN_PROVIDER_ID,
  AFTER_SIGN_IN_URL,
  RETURN_TO_PARAM,
  USER_PROVIDER_ID,
} from "@/constants/auth";
import { DEMO_URLS } from "@/constants/auth-demo";
import { isAuthDemo } from "@/features/auth-demo/config";

// Admin sign in: opens Keycloak through the admin client, so Keycloak shows the
// "Admin sign-in" page (email + password, then MFA). Then back to /admin,
// or to the admin page the route guard saved in ?next=.
// Until the admin client exists (no AUTH_KEYCLOAK_ADMIN_ID), it uses the normal sign in.
export async function GET(request: NextRequest) {
  const next =
    request.nextUrl.searchParams.get(RETURN_TO_PARAM) ?? ADMIN_HOME_URL;

  // demo mode (default, AUTH_UI not "keycloak"): the demo Admin sign-in page in this app instead of Keycloak
  if (isAuthDemo) {
    redirect(
      `${DEMO_URLS.adminSignIn}?${RETURN_TO_PARAM}=${encodeURIComponent(next)}`,
    );
  }

  const redirectTo = `${AFTER_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(next)}`;

  await signIn(hasAdminClient ? ADMIN_PROVIDER_ID : USER_PROVIDER_ID, {
    redirectTo,
  });
}
