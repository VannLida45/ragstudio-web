import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { LINKED_PARAM } from "@/constants/account";
import { USER_PROVIDER_ID } from "@/constants/auth";
import { isAuthDemo } from "@/features/auth-demo/config";
import { LINKED_ACCOUNTS_HREF } from "@/features/account/tabs";
import type { LinkedProvider } from "@/features/account/types";

const PROVIDERS: LinkedProvider[] = ["google", "github"];

// "Connect" Google or GitHub. Keycloak links accounts with an
// application-initiated action (kc_action=idp_link:<alias>): the person, who
// is already signed in, goes to Google or GitHub, then Keycloak links it and
// comes back to Linked accounts with ?linked=<alias>. The page checks Keycloak
// again, so it only says "connected" when the link really exists.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  const known = PROVIDERS.find((item) => item === provider);
  // Unknown provider, or demo mode (no Keycloak): back to the page.
  if (!known || isAuthDemo) redirect(LINKED_ACCOUNTS_HREF);

  await signIn(
    USER_PROVIDER_ID,
    { redirectTo: `${LINKED_ACCOUNTS_HREF}?${LINKED_PARAM}=${known}` },
    { kc_action: `idp_link:${known}` },
  );
}
