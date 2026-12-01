"use client";

import { ServerErrorIllustration } from "@/components/icons/server-error-illustration";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { SERVER_ERROR_COPY } from "@/constants/errors";

/** Full page shown when something breaks. */
export function ErrorScreen({
  error,
  retry,
  homeLinkOnly = false,
}: {
  error: unknown;
  retry: () => void;
  /**
   * For a root layout crash: in-app navigation can't recover from it,
   * so show a homepage link that reloads the whole page instead of Go back.
   */
  homeLinkOnly?: boolean;
}) {
  // Server errors hide their message in production and only carry this id.
  // It matches the same error in the server logs, so users can report it.
  const digest =
    error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <main className="bg-page flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-center">
      <ServerErrorIllustration className="w-full max-w-xl" />
      <p className="text-display text-accent mt-4" aria-hidden>
        {SERVER_ERROR_COPY.code}
      </p>
      <h1 className="text-h4 text-ink mt-2">
        <span className="sr-only">Error {SERVER_ERROR_COPY.code}: </span>
        {SERVER_ERROR_COPY.title}
      </h1>
      <p className="text-p1 text-ink-body mt-3 max-w-md text-balance">
        {SERVER_ERROR_COPY.description}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {homeLinkOnly ? (
          <Button
            asChild
            variant="outline"
            className="bg-card rounded-input text-btn-md h-12 px-6"
          >
            <a href="/">{SERVER_ERROR_COPY.home}</a>
          </Button>
        ) : (
          <BackButton
            fallbackHref="/"
            variant="outline"
            className="bg-card rounded-input text-btn-md h-12 px-6"
          >
            {SERVER_ERROR_COPY.back}
          </BackButton>
        )}
        <Button
          type="button"
          onClick={() => retry()}
          className="rounded-input text-btn-md h-12 px-6"
        >
          {SERVER_ERROR_COPY.retry}
        </Button>
      </div>
      {digest && (
        <p className="text-c1 text-ink-muted mt-6 font-mono">
          {SERVER_ERROR_COPY.errorId}: {digest}
        </p>
      )}
    </main>
  );
}
