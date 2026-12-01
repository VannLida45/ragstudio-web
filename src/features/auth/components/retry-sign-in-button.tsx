"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AUTH_ERROR_COPY, SIGN_IN_URL } from "@/constants/auth";

/**
 * "Try again" on the sign-in error page. It starts sign in again, which is a
 * full page load, so the button shows a spinner until the next page opens.
 */
export function RetrySignInButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);

  // Back button: the browser can show this page from its cache with the
  // spinner still on, so turn it off again.
  useEffect(() => {
    const reset = () => setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <Button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => {
        setPending(true);
        window.location.assign(SIGN_IN_URL);
      }}
      className={className}
    >
      {pending && <Spinner label="" className="text-on-inverse size-4" />}
      {pending ? AUTH_ERROR_COPY.retrying : AUTH_ERROR_COPY.retry}
    </Button>
  );
}
