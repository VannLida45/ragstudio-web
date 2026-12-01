"use client";

import { RESEND_WAIT_SECONDS } from "@/constants/auth-demo";
import { formatSeconds, useCountdown } from "../lib/countdown";

// Copied from the Keycloak theme (src/login/components/resend-countdown.tsx).

/** "Didn't get it? Check spam, or resend in 00:45". After the wait, "resend now" calls `onResend`. */
export function ResendCountdown(props: {
  onResend: () => void;
  seconds?: number;
}) {
  const { onResend, seconds = RESEND_WAIT_SECONDS } = props;
  const left = useCountdown(seconds);

  return (
    <p className="text-p3 text-ink-secondary mt-5 text-center">
      Didn&apos;t get it? Check spam, or{" "}
      {left > 0 ? (
        <span className="text-ink-muted">
          resend in <span className="tabular-nums">{formatSeconds(left)}</span>
        </span>
      ) : (
        <button
          type="button"
          onClick={onResend}
          className="text-ink font-medium hover:underline"
        >
          resend now
        </button>
      )}
    </p>
  );
}
