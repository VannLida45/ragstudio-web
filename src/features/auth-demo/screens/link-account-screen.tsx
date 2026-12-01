"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GithubIcon } from "@/components/icons/github-icon";
import {
  DEMO_PROVIDER_NAMES,
  DEMO_SOCIAL,
  DEMO_URLS as U,
  type DemoProvider,
} from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { Button, ButtonLink } from "../components/button";
import { PageHeader } from "../components/page-header";
import { PasswordField } from "../components/text-field";
import { formatSeconds, useLock } from "../lib/countdown";
import {
  checkSignIn,
  linkProvider,
  urlAfterSignIn,
} from "../lib/demo-accounts";

// Copy of the Keycloak theme's Link Account page (src/login/pages/link-account.tsx),
// checking the demo accounts instead of Keycloak.

/** "Google · name@mail.com  →  RAGStudio account". */
function LinkPreview(props: { provider: DemoProvider; email: string }) {
  const { provider, email } = props;
  const chip =
    "rounded-pill border-line bg-card text-c1 text-ink flex min-w-0 items-center gap-2 border px-3 py-1.5";

  return (
    <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
      <span className={chip}>
        {provider === "google" ? (
          <Image
            src="/logos/google.svg"
            alt=""
            width={16}
            height={16}
            className="size-4 shrink-0"
          />
        ) : (
          <GithubIcon className="size-4 shrink-0" />
        )}
        <span className="truncate">
          {DEMO_PROVIDER_NAMES[provider]} · {email}
        </span>
      </span>
      <ArrowRight aria-hidden className="text-ink-muted size-4 shrink-0" />
      <span className={chip}>RAGStudio account</span>
    </div>
  );
}

/** The email already has an account: confirm its password to link Google or GitHub. */
export function LinkAccountScreen(props: {
  provider: DemoProvider;
  email?: string;
  next?: string;
}) {
  const { provider, next } = props;
  const email = props.email || DEMO_SOCIAL[provider].email;
  const providerName = DEMO_PROVIDER_NAMES[provider];

  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const { lockLeft, startLock } = useLock();
  const locked = lockLeft > 0;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setError("Please enter your password.");
      document.getElementById("password")?.focus();
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    const result = checkSignIn(email, password);

    const url = urlAfterSignIn(email, result, next);
    if (url) {
      linkProvider(provider);
      // Full page load, so the route guard reads the new session cookie
      window.location.assign(url);
      return;
    }

    setIsSubmitting(false);
    setPassword("");
    if (result.kind === "locked") startLock(result.secondsLeft);
    setError(
      result.kind === "locked"
        ? "Too many failed attempts. Sign-in is locked for a short time."
        : "Incorrect password. Please try again.",
    );
    document.getElementById("password")?.focus();
  };

  return (
    <AuthCard>
      <PageHeader
        title="Link Account"
        subtitle={`An account with ${email} already exists. Confirm your password to link ${providerName} sign in.`}
      />
      <LinkPreview provider={provider} email={email} />
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="current-password"
          autoFocus
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(undefined);
          }}
          error={error}
          labelAside={
            <Link
              href={U.forgotPassword}
              className="text-p3 text-ink-secondary hover:text-ink hover:underline"
            >
              Forgot password?
            </Link>
          }
        />
        <Button
          type="submit"
          disabled={isSubmitting || locked}
          // The design keeps the locked button black, not the grey disabled look
          className={locked ? "disabled:bg-inverse!" : undefined}
        >
          {locked ? (
            <span>
              Locked · try again in{" "}
              <span className="tabular-nums">{formatSeconds(lockLeft)}</span>
            </span>
          ) : isSubmitting ? (
            "Linking…"
          ) : (
            `Confirm & link ${providerName}`
          )}
        </Button>
        <ButtonLink href={U.signIn} variant="secondary">
          Cancel
        </ButtonLink>
      </form>
      <p className="text-p3 text-ink-secondary mt-6">
        You can connect or disconnect Google and GitHub anytime in Profile →
        Linked accounts
      </p>
    </AuthCard>
  );
}
