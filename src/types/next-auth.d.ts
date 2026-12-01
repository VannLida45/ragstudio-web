// Adds the Keycloak realm roles to the Auth.js session and token types.
import type { DefaultSession } from "next-auth";
import type { SessionEndReason } from "@/constants/auth";

declare module "next-auth" {
  interface Session {
    user: {
      roles: string[];
    } & DefaultSession["user"];
    /** Set when Keycloak ended the session. The route guard then signs this browser out. */
    sessionEnded?: SessionEndReason;
  }
}

// next-auth/jwt only re-exports this type, so it is extended here
declare module "@auth/core/jwt" {
  interface JWT {
    roles?: string[];
    /** Sent to the API by src/lib/api.ts. Never copy it to the session. */
    accessToken?: string;
    refreshToken?: string;
    /** Which Keycloak client signed in: "keycloak" (user) or "keycloak-admin" */
    provider?: string;
    /** When the tokens were last renewed with Keycloak (ms since 1970). */
    checkedAt?: number;
    /** Set when Keycloak said the session has ended. */
    sessionEnded?: SessionEndReason;
  }
}
