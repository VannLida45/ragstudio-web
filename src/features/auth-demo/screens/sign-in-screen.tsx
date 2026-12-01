"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { DEMO_URLS as U } from "@/constants/auth-demo";
import { Button } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { FormMessage, type Message } from "../components/form-message";
import { PageHeader } from "../components/page-header";
import { SocialButtons } from "../components/social-buttons";
import { SplitLayout } from "../components/split-layout";
import { PasswordField, TextField } from "../components/text-field";
import { formatSeconds, useLock } from "../lib/countdown";
import {
  checkSignIn,
  socialSignInUrl,
  urlAfterSignIn,
} from "../lib/demo-accounts";
import { getEmailError, getEmailTypingError } from "../lib/validation";

// Copy of the Keycloak theme's Sign In page (src/login/pages/login.tsx),
// checking the demo accounts instead of Keycloak.

/** Messages for `?state=` at the top of the form. */
const STATE_MESSAGES: Record<string, Message> = {
  "google-failed": {
    type: "error",
    summary: "Google sign-in failed. Please try again.",
  },
  "github-failed": {
    type: "error",
    summary: "GitHub sign-in failed. Please try again.",
  },
};

/** Short pause so the "Signing in…" button is visible, like a real request. */
const wait = () => new Promise((resolve) => setTimeout(resolve, 600));

export function SignInScreen(props: {
  variant: "user" | "admin";
  /** Page to open after sign in (from the route guard) */
  next?: string;
  email?: string;
  /** Opened from the demo menu or after restoring an account */
  state?: string;
}) {
  const { variant, next, state } = props;
  const isAdmin = variant === "admin";

  const [username, setUsername] = useState(props.email ?? "");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Empty or badly typed field errors, shown after the user presses "Sign in"
  const [errors, setErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  // "Wrong password" from the demo accounts (attemptsLeft is unknown for unknown emails)
  const [wrong, setWrong] = useState<{ attemptsLeft?: number } | null>(
    state === "wrong-password" ? { attemptsLeft: 3 } : null,
  );
  // The demo menu's "Locked" opens the same time as the design
  const { lockLeft, startLock } = useLock(state === "locked" ? 119 : 0);
  const locked = lockLeft > 0;

  const message = state ? STATE_MESSAGES[state] : undefined;

  const credentialsError = locked
    ? "Too many failed attempts. Sign-in is locked for a short time."
    : wrong
      ? wrong.attemptsLeft === undefined
        ? "Invalid email or password."
        : `Invalid email or password. ${wrong.attemptsLeft} ${wrong.attemptsLeft === 1 ? "attempt" : "attempts"} left before a temporary lock.`
      : undefined;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fieldErrors = {
      username: getEmailError(username),
      password: !password ? "Please enter your password." : undefined,
    };
    if (fieldErrors.username || fieldErrors.password) {
      setErrors(fieldErrors);
      document
        .getElementById(fieldErrors.username ? "username" : "password")
        ?.focus();
      return;
    }

    setIsSubmitting(true);
    await wait();
    const result = checkSignIn(username, password);

    const url = urlAfterSignIn(username, result, next);
    if (url) {
      // Full page load, so the route guard and sidebars read the new session cookie
      window.location.assign(url);
      return;
    }

    setIsSubmitting(false);
    setPassword("");
    if (result.kind === "locked") {
      setWrong(null);
      startLock(result.secondsLeft);
    } else if (result.kind === "wrong") {
      setWrong({ attemptsLeft: result.attemptsLeft });
    }
    document.getElementById("password")?.focus();
  };

  const forgotPasswordUrl = isAdmin
    ? `${U.forgotPassword}?for=admin`
    : U.forgotPassword;

  return (
    <SplitLayout panelSide="right">
      <PageHeader
        align="left"
        eyebrow={isAdmin ? "Admin console" : undefined}
        title={isAdmin ? "Admin sign-in" : "Sign In"}
        subtitle={
          isAdmin
            ? "Welcome back. Sign in to manage users, models and chatbots."
            : "Welcome back. Sign in to manage your chatbots and knowledge bases."
        }
      />

      {!isAdmin && !locked && (
        <SocialButtons
          dividerText="or sign in with email"
          // Google: has an account, asks to link it first. GitHub: no account yet.
          onGoogle={() =>
            window.location.assign(socialSignInUrl("google", next))
          }
          onGithub={() =>
            window.location.assign(socialSignInUrl("github", next))
          }
        />
      )}

      {!credentialsError && <FormMessage message={message} />}

      <form
        id="kc-form-login"
        noValidate
        onSubmit={onSubmit}
        className="space-y-4 tall:space-y-6"
      >
        <TextField
          id="username"
          name="username"
          label="Email"
          type="text"
          inputMode="email"
          autoComplete="username"
          autoFocus
          placeholder={
            isAdmin ? "you@company.com" : "Enter your username or email"
          }
          plainLabel={isAdmin}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setErrors((prev) => ({ ...prev, username: undefined }));
          }}
          error={errors.username ?? getEmailTypingError(username)}
          // While locked only the password box is red (the lock is about the password)
          invalid={!!credentialsError && !locked}
        />

        <PasswordField
          id="password"
          name="password"
          label="Password"
          plainLabel={isAdmin}
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password ?? credentialsError}
          labelAside={
            <Link
              href={forgotPasswordUrl}
              className="text-p3 text-ink-secondary hover:text-ink hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        {!locked && (
          <label className="text-p3 text-ink-body flex w-fit cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              id="rememberMe"
              name="rememberMe"
              defaultChecked
              className="accent-ink size-4 cursor-pointer"
            />
            {isAdmin ? "Remember me on this device" : "Remember me"}
          </label>
        )}

        <Button
          type="submit"
          id="kc-login"
          disabled={isSubmitting || locked || !password || !username.trim()}
          // The design keeps the locked button black, not the grey disabled look
          className={locked ? "disabled:bg-inverse!" : undefined}
        >
          {locked ? (
            <span>
              Locked · try again in{" "}
              <span className="tabular-nums">{formatSeconds(lockLeft)}</span>
            </span>
          ) : isSubmitting ? (
            "Signing in…"
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      {/* Admin accounts are made by the team, so the admin page has no sign-up link */}
      {isAdmin ? null : locked ? (
        <FooterLink text="Forgot your password?" href={forgotPasswordUrl}>
          Reset password
        </FooterLink>
      ) : (
        <FooterLink text="Don’t have an account?" href={U.signUp}>
          Create an account
        </FooterLink>
      )}
    </SplitLayout>
  );
}
