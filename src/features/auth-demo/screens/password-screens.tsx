"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, KeyRound, Mail, Timer } from "lucide-react";
import {
  DEMO_ACCOUNTS,
  DEMO_URLS as U,
  RESET_LINK_MINUTES,
} from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { Button, ButtonLink } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { PageHeader } from "../components/page-header";
import { PasswordStrength } from "../components/password-strength";
import { ResendCountdown } from "../components/resend-countdown";
import { Callout, StatusBox } from "../components/status-box";
import { SuccessToast } from "../components/success-toast";
import { PasswordField, TextField } from "../components/text-field";
import { setPassword as saveNewPassword } from "../lib/demo-accounts";
import { getPasswordChecks, getPasswordStrength } from "../lib/password-rules";
import { getEmailError, getEmailTypingError } from "../lib/validation";
import { DemoEmailLink } from "./verify-email-screens";

// Copies of the Keycloak theme's password pages (login-reset-password.tsx,
// check-email.tsx, login-update-password.tsx, link-expired.tsx).

/** Time to read the "Password updated" message before going to sign in. */
const REDIRECT_DELAY_MS = 3000;

/** "?for=admin" keeps the admin pages (no "Sign up" link) through the flow. */
const forParam = (forAdmin: boolean) => (forAdmin ? "&for=admin" : "");

/** "Forgot Password" (enter your email). */
export function ForgotPasswordScreen(props: { forAdmin: boolean }) {
  const { forAdmin } = props;
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Empty or badly typed email error, shown after the user presses "Send reset link"
  const [error, setError] = useState<string>();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = getEmailError(email);
    if (next) {
      setError(next);
      document.getElementById("username")?.focus();
      return;
    }
    setIsSubmitting(true);
    // Like Keycloak: the same answer whether or not the account exists
    router.push(
      `${U.checkEmail}?email=${encodeURIComponent(email.trim())}${forParam(forAdmin)}`,
    );
  };

  return (
    <AuthCard>
      <PageHeader
        icon={KeyRound}
        title="Forgot Password"
        subtitle="Enter the email you use for RAGStudio and we’ll send you a link to reset it."
      />
      <form
        id="kc-reset-password-form"
        noValidate
        onSubmit={onSubmit}
        className="space-y-6"
      >
        <TextField
          id="username"
          name="username"
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="Enter your email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(undefined);
          }}
          error={error ?? getEmailTypingError(email)}
        />
        <Button type="submit" disabled={isSubmitting || !email.trim()}>
          {isSubmitting ? "Sending reset link…" : "Send reset link"}
        </Button>
      </form>
      {/* Admin accounts are made by the team, so admins get "Back to sign in" instead of "Sign up" */}
      {forAdmin ? (
        <FooterLink text="Remembered it?" href={U.adminSignIn}>
          Back to sign in
        </FooterLink>
      ) : (
        <FooterLink text="Don’t have an account?" href={U.signUp}>
          Sign up
        </FooterLink>
      )}
    </AuthCard>
  );
}

/** Shown after "Send reset link". */
export function CheckEmailScreen(props: { email?: string; forAdmin: boolean }) {
  const { email, forAdmin } = props;
  const [resends, setResends] = useState(0);
  const forgotPasswordUrl = forAdmin
    ? `${U.forgotPassword}?for=admin`
    : U.forgotPassword;
  const resetUrl = `${U.resetPassword}?email=${encodeURIComponent(email || DEMO_ACCOUNTS[0].email)}${forParam(forAdmin)}`;

  return (
    <AuthCard>
      <PageHeader
        icon={Mail}
        title="Check Your Email"
        subtitle={`If an account exists for ${email || "that email"}, we’ve sent a link to reset your password.`}
      />
      <div className="space-y-6">
        <StatusBox
          tone="warning"
          icon={Timer}
          label="Link expires in"
          value={`${RESET_LINK_MINUTES} minutes`}
          aside={
            <span className="rounded-pill border-warning-line bg-card text-c2 text-warning-text border px-3 py-1">
              Single-use
            </span>
          }
        />
        <ButtonLink href={forAdmin ? U.adminSignIn : U.signIn}>
          Back to sign in
        </ButtonLink>
      </div>
      <ResendCountdown
        key={resends}
        onResend={() => setResends((n) => n + 1)}
      />
      <FooterLink text="Wrong email?" href={forgotPasswordUrl}>
        Try another address
      </FooterLink>
      <DemoEmailLink href={resetUrl}>Open the reset link</DemoEmailLink>
    </AuthCard>
  );
}

/** "Reset Password" (choose a new password), opened from the email link. */
export function ResetPasswordScreen(props: {
  email?: string;
  forAdmin: boolean;
}) {
  const { forAdmin } = props;
  const email = props.email || DEMO_ACCOUNTS[0].email;
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isDone, setIsDone] = useState(false);
  const signInUrl = forAdmin ? U.adminSignIn : U.signIn;

  // After a reset: show the message for a moment, then go to sign in
  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(
      () =>
        router.push(`${signInUrl}?email=${encodeURIComponent(email)}`),
      REDIRECT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [isDone, router, signInUrl, email]);

  const checks = useMemo(
    () => getPasswordChecks({ password, email, withCommonCheck: false }),
    [password, email],
  );
  const strength = getPasswordStrength(password, checks);
  const matches = confirm.length > 0 && confirm === password;
  const mismatch =
    confirm.length > 0 && confirm !== password
      ? "Passwords don’t match."
      : undefined;

  // Empty-field errors, shown after the user presses "Reset password"
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = {
      password: !password
        ? "Please enter a new password."
        : checks.some((check) => !check.ok)
          ? "Your password doesn’t meet the requirements above."
          : strength < 2
            ? "This password is too weak. Make it longer, or mix in capitals, numbers or symbols."
            : undefined,
      confirm: !confirm ? "Please confirm your password." : mismatch,
    };
    if (next.password || next.confirm) {
      setErrors(next);
      document
        .getElementById(next.password ? "password-new" : "password-confirm")
        ?.focus();
      return;
    }
    saveNewPassword(email, password);
    setIsDone(true);
  };

  return (
    <>
      {/* Outside the card, so the message stays at the top of the screen */}
      {isDone && (
        <SuccessToast title="Password updated">
          Your password was reset and other sessions were signed out.
          Redirecting to sign in…
        </SuccessToast>
      )}
      <AuthCard>
        <PageHeader
          title="Reset Password"
          subtitle={`Choose a strong password you haven’t used before for ${email}.`}
        />
        <form
          id="kc-passwd-update-form"
          noValidate
          onSubmit={onSubmit}
          className="space-y-4 tall:space-y-6"
        >
          <PasswordField
            id="password-new"
            name="password-new"
            label="New password"
            autoComplete="new-password"
            autoFocus
            placeholder="Create a password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            error={errors.password}
            below={
              password.length > 0 && (
                <PasswordStrength strength={strength} checks={checks} />
              )
            }
          />
          <PasswordField
            id="password-confirm"
            name="password-confirm"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setErrors((prev) => ({ ...prev, confirm: undefined }));
            }}
            error={errors.confirm ?? mismatch}
            below={
              matches && (
                <p
                  aria-live="polite"
                  className="text-p4 text-success-text mt-2 flex items-center gap-2"
                >
                  <CircleCheck aria-hidden className="size-4" />
                  Passwords match
                </p>
              )
            }
          />

          <Callout title="You’ll be logged out everywhere else">
            After resetting, all other active sessions on other devices will be
            logged out.
          </Callout>

          <Button
            type="submit"
            disabled={isDone}
            // The design keeps the button black while the message shows
            className="disabled:bg-inverse!"
          >
            Reset password
          </Button>
        </form>
        <FooterLink text="Changed your mind?" href={signInUrl}>
          Back to Sign in
        </FooterLink>
      </AuthCard>
    </>
  );
}

/** Expired or already used password reset link. */
export function ResetLinkExpiredScreen() {
  return (
    <AuthCard>
      <PageHeader
        title="Link Expired"
        subtitle={`This reset link has expired or was already used. Reset links are valid for ${RESET_LINK_MINUTES} minutes and can only be used once.`}
      />
      <ButtonLink href={U.forgotPassword}>Request new reset link</ButtonLink>
      <FooterLink text="Remembered it?" href={U.signIn}>
        Back to Sign in
      </FooterLink>
    </AuthCard>
  );
}
