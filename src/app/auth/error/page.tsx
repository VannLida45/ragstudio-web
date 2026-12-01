import type { Metadata } from "next";
import Link from "next/link";
import { ServerErrorIllustration } from "@/components/icons/server-error-illustration";
import { Button } from "@/components/ui/button";
import { AUTH_ERROR_COPY } from "@/constants/auth";
import { RetrySignInButton } from "@/features/auth/components/retry-sign-in-button";

export const metadata: Metadata = { title: AUTH_ERROR_COPY.Default.title };

// Auth.js sends failed sign ins here (see `pages.error` in src/auth.ts).
// The ?error= value picks the text. Unknown values use the default text.
const KNOWN_ERRORS = ["Configuration", "AccessDenied", "Verification"] as const;
type KnownError = (typeof KNOWN_ERRORS)[number];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const value = (await searchParams).error;
  const code = KNOWN_ERRORS.find((known) => known === value) as
    | KnownError
    | undefined;
  const copy: { code?: string; title: string; description: string } =
    AUTH_ERROR_COPY[code ?? "Default"];

  return (
    <main className="bg-page flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10 text-center">
      <div className="relative flex w-full max-w-xl items-center justify-center">
        {/* Big faded number behind the picture (server errors only) */}
        {copy.code && (
          <p
            aria-hidden
            className="text-error-code text-muted absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap select-none"
          >
            {copy.code}
          </p>
        )}
        <ServerErrorIllustration className="relative w-full max-w-sm" />
      </div>
      <h1 className="text-h3 text-ink mt-6">
        {copy.code && <span className="sr-only">Error {copy.code}: </span>}
        {copy.title}
      </h1>
      <p className="text-p1 text-ink-body mt-3 max-w-lg">
        {copy.description}
      </p>
      {/* Two equal columns: both buttons get the width of the wider one */}
      <div className="mt-8 inline-grid grid-cols-2 gap-3">
        <Button
          asChild
          variant="outline"
          className="rounded-input text-btn-md bg-card h-12 w-full px-6"
        >
          <Link href="/">{AUTH_ERROR_COPY.home}</Link>
        </Button>
        <RetrySignInButton className="rounded-input text-btn-md h-12 w-full px-6" />
      </div>
    </main>
  );
}
