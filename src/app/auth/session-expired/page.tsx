import type { Metadata } from "next";
import Link from "next/link";
import { SignedOutIllustration } from "@/components/icons/signed-out-illustration";
import { Button } from "@/components/ui/button";
import {
  ADMIN_HOME_URL,
  ADMIN_SIGN_IN_URL,
  AUTH_ERROR_COPY,
  RETURN_TO_PARAM,
  SESSION_END_REASON_PARAM,
  SESSION_END_REASONS,
  SESSION_EXPIRED_ACTION,
  SESSION_EXPIRED_COPY,
  SIGN_IN_URL,
  type SessionEndReason,
} from "@/constants/auth";
import { askSessionEndReason } from "@/lib/keycloak-session";

export const metadata: Metadata = { title: "Signed out" };

const REASONS: readonly string[] = Object.values(SESSION_END_REASONS);

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const value = params[RETURN_TO_PARAM];
  const next = typeof value === "string" ? value : undefined;
  const signInUrl = next?.startsWith(ADMIN_HOME_URL) ? ADMIN_SIGN_IN_URL : SIGN_IN_URL;
  const href = next
    ? `${signInUrl}?${RETURN_TO_PARAM}=${encodeURIComponent(next)}`
    : signInUrl;

  // The route guard sends the reason. A page that got a 401 does not know it, so ask Keycloak.
  const given = params[SESSION_END_REASON_PARAM];
  const reason: SessionEndReason =
    typeof given === "string" && REASONS.includes(given)
      ? (given as SessionEndReason)
      : await askSessionEndReason();
  const copy = SESSION_EXPIRED_COPY[reason];

  return (
    <main className="bg-page flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-center">
      <SignedOutIllustration variant={reason} className="w-full max-w-xl" />
      <h1 className="text-h3 text-ink mt-6">{copy.title}</h1>
      <p className="text-p1 text-ink-body mt-3 max-w-md text-balance">{copy.description}</p>
      {/* Two equal columns: both buttons get the width of the wider one */}
      <div className="mt-8 inline-grid grid-cols-2 gap-3">
        <Button
          asChild
          variant="outline"
          className="rounded-input text-btn-md bg-card h-12 w-full px-6"
        >
          <Link href="/">{AUTH_ERROR_COPY.home}</Link>
        </Button>
        {/* A full page load: sign in is a route handler that sends the browser to Keycloak. */}
        <Button asChild className="rounded-input text-btn-md h-12 w-full px-6">
          <a href={href}>{SESSION_EXPIRED_ACTION}</a>
        </Button>
      </div>
    </main>
  );
}
