"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { Check, Copy } from "lucide-react";
import { ADMIN_HOME_URL, USER_HOME_URL } from "@/constants/auth";
import {
  AUTHENTICATOR_APPS,
  DEMO_ACCOUNTS,
  DEMO_MFA_CODE,
  DEMO_MFA_KEY,
  MFA_DIGITS,
  SUPPORT_URL,
} from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { Button } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { focusFirstCodeBox, OtpInput } from "../components/otp-input";
import { PageHeader } from "../components/page-header";
import { Callout } from "../components/status-box";
import { FieldError } from "../components/text-field";
import {
  accountName,
  accountRole,
  markMfaReady,
  setDemoSession,
} from "../lib/demo-accounts";
import { getCodeError } from "../lib/validation";

// Copies of the Keycloak theme's MFA pages (login-config-totp.tsx, login-otp.tsx).
// The demo "authenticator app" code is DEMO_MFA_CODE.

type Props = { email?: string; next?: string };

const fallbackAdmin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!.email;

/** Checks the code, then signs the admin or user in. Returns the error text, if any. */
function useVerify(props: Props, afterSuccess?: (email: string) => void) {
  const email = props.email || fallbackAdmin;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit =
    (labelId: string) => async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const next =
        getCodeError(code, MFA_DIGITS) ??
        (code !== DEMO_MFA_CODE
          ? "That code didn’t work. Codes refresh every 30 seconds — enter the newest one."
          : undefined);
      if (next) {
        setError(next);
        focusFirstCodeBox(labelId);
        return;
      }
      setIsSubmitting(true);
      await new Promise((resolve) => setTimeout(resolve, 600));
      afterSuccess?.(email);
      const role = accountRole(email);
      setDemoSession({ email, name: accountName(email), role });
      const target =
        props.next?.startsWith("/") && !props.next.startsWith("//")
          ? props.next
          : role === "admin"
            ? ADMIN_HOME_URL
            : USER_HOME_URL;
      // Full page load, so the route guard reads the new session cookie
      window.location.assign(target);
    };

  const onCodeChange = (value: string) => {
    setCode(value);
    setError(undefined);
  };

  return { error, isSubmitting, onSubmit, onCodeChange };
}

function Step(props: { n: number; children: ReactNode }) {
  return (
    <li className="text-p4 text-ink flex gap-3">
      <span aria-hidden className="text-c2 text-ink-muted pt-0.5">
        {props.n}
      </span>
      <span>{props.children}</span>
    </li>
  );
}

/** "Set Up Authenticator" (first admin sign-in). */
export function MfaSetupScreen(props: Props) {
  const { error, isSubmitting, onSubmit, onCodeChange } = useVerify(
    props,
    markMfaReady,
  );
  const [copied, setCopied] = useState(false);

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_MFA_KEY.replace(/\s/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the key is still visible to copy by hand
    }
  };

  return (
    <AuthCard>
      <PageHeader
        title="Set Up Authenticator"
        subtitle="Admin accounts must use an authenticator app (TOTP). This takes about a minute."
      />
      <div className="space-y-6">
        <Callout title="Multi-Factor Authentication is required for Admins">
          You can’t access the Admin console until setup is complete.
        </Callout>

        <div className="rounded-input border-line bg-subtle flex flex-col items-center gap-5 border p-4 text-left sm:flex-row sm:p-5">
          <Image
            src="/images/demo-mfa-qr.png"
            alt="QR code for your authenticator app"
            width={144}
            height={144}
            draggable={false}
            className="rounded-small border-line bg-card size-36 shrink-0 border p-2 sm:size-32"
          />
          <ol className="w-full min-w-0 space-y-3">
            <Step n={1}>Scan the QR code with {AUTHENTICATOR_APPS}.</Step>
            <Step n={2}>Or enter this key manually:</Step>
            <li className="rounded-small border-line bg-card flex items-center justify-between gap-2 border py-1.5 pr-1.5 pl-3">
              <code className="text-c2 text-ink min-w-0 font-mono font-medium tracking-wide wrap-break-word">
                {DEMO_MFA_KEY}
              </code>
              <button
                type="button"
                onClick={copyKey}
                className="rounded-tag text-c2 text-ink-secondary hover:bg-subtle hover:text-ink flex shrink-0 items-center gap-1.5 px-2.5 py-1.5"
              >
                {copied ? (
                  <Check aria-hidden className="size-4" />
                ) : (
                  <Copy aria-hidden className="size-4" />
                )}
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
            </li>
          </ol>
        </div>

        <form
          id="kc-totp-settings-form"
          noValidate
          onSubmit={onSubmit("totp-label")}
          className="space-y-6"
        >
          <p id="totp-label" className="text-label text-ink uppercase">
            <span className="mr-2">3</span>Enter the {MFA_DIGITS}-digit code
          </p>
          <OtpInput
            labelId="totp-label"
            length={MFA_DIGITS}
            error={!!error}
            onChange={onCodeChange}
          />
          {error && (
            <div className="flex justify-center">
              <FieldError id="totp-error">{error}</FieldError>
            </div>
          )}
          <Button type="submit" id="saveTOTPBtn" disabled={isSubmitting}>
            {isSubmitting ? "Verifying…" : "Verify"}
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}

/** "Enter Verification Code" (later admin sign-ins, and users with MFA turned on). */
export function MfaCodeScreen(props: Props) {
  const { error, isSubmitting, onSubmit, onCodeChange } = useVerify(props);
  const email = props.email || fallbackAdmin;

  return (
    <AuthCard>
      <PageHeader
        title="Enter Verification Code"
        subtitle={`Enter the ${MFA_DIGITS}-digit code from your authenticator app for ${email}.`}
      />
      <form
        id="kc-otp-login-form"
        noValidate
        onSubmit={onSubmit("otp-label")}
        className="space-y-6"
      >
        <p id="otp-label" className="sr-only">
          Enter the {MFA_DIGITS}-digit code
        </p>
        <OtpInput
          labelId="otp-label"
          length={MFA_DIGITS}
          error={!!error}
          onChange={onCodeChange}
        />
        {error ? (
          <div className="flex justify-center">
            <FieldError id="otp-error">{error}</FieldError>
          </div>
        ) : (
          <p className="text-p4 text-ink-secondary text-left">
            Code refreshes every 30 seconds
          </p>
        )}
        <Button type="submit" id="kc-login" disabled={isSubmitting}>
          {isSubmitting ? "Verifying…" : "Verify"}
        </Button>
      </form>
      <FooterLink text="Lost your device?" href={SUPPORT_URL}>
        Contact your administrator
      </FooterLink>
    </AuthCard>
  );
}
