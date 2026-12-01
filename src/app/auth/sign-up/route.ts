import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import {
  AFTER_SIGN_IN_URL,
  GET_STARTED_URL,
  RETURN_TO_PARAM,
  USER_PROVIDER_ID,
} from "@/constants/auth";
import { DEMO_URLS } from "@/constants/auth-demo";
import { isAuthDemo } from "@/features/auth-demo/config";

// "Sign up" button: opens the Keycloak sign-up page directly
// (prompt=create needs Keycloak 24 or newer).
export async function GET() {
  // demo mode (default, AUTH_UI not "keycloak"): the demo Sign Up page in this app instead of Keycloak
  if (isAuthDemo) redirect(DEMO_URLS.signUp);

  await signIn(
    USER_PROVIDER_ID,
    {
      redirectTo: `${AFTER_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(GET_STARTED_URL)}`,
    },
    { prompt: "create" },
  );
}
