import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";
import { ADMIN_PROVIDER_ID, AUTH_ERROR_URL, SIGN_IN_URL } from "@/constants/auth";
import { isAuthDemo, readDemoSession } from "@/features/auth-demo/config";
import {
  keycloakClientFor,
  refreshKeycloakToken,
  SESSION_CHECK_MS,
} from "@/lib/keycloak-session";

// Auth.js with Keycloak, with two Keycloak clients in the same realm:
// - user sign in: AUTH_KEYCLOAK_ID / AUTH_KEYCLOAK_SECRET (read by the provider itself)
// - admin sign in: AUTH_KEYCLOAK_ADMIN_ID / AUTH_KEYCLOAK_ADMIN_SECRET (optional)
// Both use AUTH_KEYCLOAK_ISSUER (see .env.example).

/** True when the admin client is set up. Without it, admins use the normal sign in. */
export const hasAdminClient = !!process.env.AUTH_KEYCLOAK_ADMIN_ID;

/** Reads the realm roles ("USER", "ADMIN", ...) from a Keycloak access token. */
function getRealmRoles(accessToken: string): string[] {
  try {
    // The token comes straight from Keycloak (server to server),
    // so we only read its payload here.
    const payload = JSON.parse(
      Buffer.from(accessToken.split(".")[1], "base64url").toString(),
    ) as { realm_access?: { roles?: string[] } };
    return payload.realm_access?.roles ?? [];
  } catch {
    return [];
  }
}

/**
 * Ends the user's session in Keycloak too (server to server).
 * Without this, the next "Sign in" would skip the password.
 */
async function signOutOfKeycloak(refreshToken: string, provider?: string) {
  // A session must be ended with the same client that started it
  const client = keycloakClientFor(provider);
  try {
    await fetch(
      `${process.env.AUTH_KEYCLOAK_ISSUER}/protocol/openid-connect/logout`,
      {
        method: "POST",
        body: new URLSearchParams({
          client_id: client.id ?? "",
          client_secret: client.secret ?? "",
          refresh_token: refreshToken,
        }),
      },
    );
  } catch {
    // Keycloak not reachable: the app session is still removed.
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Keycloak,
    ...(hasAdminClient
      ? [
          Keycloak({
            id: ADMIN_PROVIDER_ID,
            name: "Keycloak (admin)",
            clientId: process.env.AUTH_KEYCLOAK_ADMIN_ID,
            clientSecret: process.env.AUTH_KEYCLOAK_ADMIN_SECRET,
            issuer: process.env.AUTH_KEYCLOAK_ISSUER,
          }),
        ]
      : []),
  ],
  // Our own pages instead of the built-in Auth.js ones. A failed return from
  // Keycloak goes to SIGN_IN_URL?error=..., which handles it (see that route).
  pages: { signIn: SIGN_IN_URL, error: AUTH_ERROR_URL },
  callbacks: {
    async jwt({ token, account }) {
      // `account` is only set right after sign in
      if (account?.access_token) {
        token.roles = getRealmRoles(account.access_token);
        // Sent to the API by src/lib/api.ts. Never copy it to the session.
        token.accessToken = account.access_token;
        // Kept in the encrypted session cookie only (never sent to the browser
        // as readable data). Used to renew the tokens and to end the Keycloak session on sign out.
        token.refreshToken = account.refresh_token;
        token.provider = account.provider;
        token.checkedAt = Date.now();
        delete token.sessionEnded;
        return token;
      }

      // About once a minute, renew the tokens. This also tells us when Keycloak
      // ended the session (logged out from another device, or expired), so the
      // route guard can sign this browser out on its next page.
      if (token.sessionEnded || !token.refreshToken) return token;
      if (Date.now() - (token.checkedAt ?? 0) < SESSION_CHECK_MS) return token;

      const result = await refreshKeycloakToken(token.refreshToken, token.provider);
      token.checkedAt = Date.now();
      if (result.ok) {
        token.accessToken = result.accessToken;
        token.roles = getRealmRoles(result.accessToken);
        if (result.refreshToken) token.refreshToken = result.refreshToken;
      } else if (result.reason) {
        token.sessionEnded = result.reason;
      }
      // reason null: Keycloak not reachable. Keep the session and try again next minute.
      return token;
    },
    session({ session, token }) {
      session.user.roles = token.roles ?? [];
      // Only the reason, never a token.
      if (token.sessionEnded) session.sessionEnded = token.sessionEnded;
      return session;
    },
  },
  events: {
    async signOut(message) {
      const token = "token" in message ? message.token : undefined;
      if (token?.refreshToken)
        await signOutOfKeycloak(token.refreshToken, token.provider);
    },
  },
});

/**
 * Name, email and photo of the signed-in user, for the sidebars.
 * Undefined when nobody is signed in (the sidebars then show mock data,
 * while the route guard is off).
 */
export async function getSignedInUser() {
  // demo mode (default, AUTH_UI not "keycloak"): the demo account signed in on the demo screens
  if (isAuthDemo) {
    const demo = readDemoSession(await cookies());
    return demo ? { name: demo.name, email: demo.email } : undefined;
  }
  try {
    const session = await auth();
    const email = session?.user?.email;
    if (!email) return undefined;
    return { name: session.user.name || email, email, image: session.user.image };
  } catch {
    // Auth.js is not set up on this machine (no .env.local): use mock data.
    return undefined;
  }
}
