// Reads the Auth.js session cookie on the server (the JWT with the Keycloak tokens).
// Server only. Never log what it returns.
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";

export async function readAuthToken() {
  const requestHeaders = await headers();
  return getToken({
    req: { headers: requestHeaders },
    secret: process.env.AUTH_SECRET,
    // HTTPS uses a different cookie name
    secureCookie:
      process.env.AUTH_URL?.startsWith("https://") ||
      requestHeaders.get("x-forwarded-proto")?.startsWith("https") ||
      false,
  });
}
