"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, Mail, RefreshCw, SquarePen } from "lucide-react";
import { GET_STARTED_URL } from "@/constants/auth";
import {
  DEMO_ACCOUNTS,
  DEMO_URLS as U,
  NEW_LINK_WAIT_SECONDS,
  VERIFY_LINK_HOURS,
} from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { Button, ButtonLink } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { PageHeader } from "../components/page-header";
import { ResendCountdown } from "../components/resend-countdown";
import { StatusBox } from "../components/status-box";
import { TextField } from "../components/text-field";
import { verifyEmail } from "../lib/demo-accounts";

// Copies of the Keycloak theme's email verification pages
// (login-verify-email.tsx, info.tsx "Email Verified", link-expired.tsx).

/** How long the "Verifying Email" page shows, like a real request. */
const VERIFYING_MS = 1200;

const verifyingUrl = (email: string) =>
  `${U.verifyingEmail}?email=${encodeURIComponent(email)}`;

/** Stands in for the link in the email (there is no real email in the demo). */
export function DemoEmailLink(props: { href: string; children: string }) {
  return (
    <p className="rounded-input border-line-dashed text-p3 text-ink-secondary mt-6 border border-dashed px-4 py-3 text-center">
      Demo: no real email is sent.{" "}
      <Link href={props.href} className="text-ink font-medium hover:underline">
        {props.children}
      </Link>
    </p>
  );
}

const fallbackEmail = DEMO_ACCOUNTS[0].email;

/** "Verify Email", or "New Link Sent" right after a resend. */
export function VerifyEmailScreen(props: { email?: string; resent?: boolean }) {
  const email = props.email || fallbackEmail;
  // Each resend restarts the countdown: 00:45 at first, 00:59 on "New Link Sent"
  const [resends, setResends] = useState(props.resent ? 1 : 0);
  const resent = resends > 0;
  const resend = () => setResends((n) => n + 1);

  return (
    <AuthCard>
      {resent ? (
        <PageHeader
          title="New Link Sent"
          subtitle="We sent a fresh verification link to your inbox. Older links no longer work."
        />
      ) : (
        <PageHeader
          icon={Mail}
          title="Verify Email"
          subtitle="We sent a verification link to your email. Click it to activate your RAGStudio account."
        />
      )}
      <div className="space-y-6">
        <StatusBox
          label="Sent to"
          value={email}
          aside={
            <Link
              href={U.signUp}
              className="text-p4 text-ink flex items-center gap-2 hover:underline"
            >
              <SquarePen aria-hidden className="size-4" />
              Change email
            </Link>
          }
        />
        <Button onClick={resend}>
          <RefreshCw aria-hidden className="size-5" />
          Resend verification email
        </Button>
      </div>
      <ResendCountdown
        key={resends}
        onResend={resend}
        seconds={resent ? NEW_LINK_WAIT_SECONDS : undefined}
      />
      <FooterLink text="Already verified?" href={U.signIn}>
        Sign in
      </FooterLink>
      <DemoEmailLink href={verifyingUrl(email)}>
        Open the verification link
      </DemoEmailLink>
    </AuthCard>
  );
}

/** Signing in before verifying the email. */
export function VerifyFirstScreen(props: { email?: string }) {
  const email = props.email || "unverified@ragstudio.demo";

  return (
    <AuthCard>
      <PageHeader
        icon={Mail}
        iconTone="inverse"
        title="Verify Your Email First"
        subtitle="This account hasn’t been verified yet, so you can’t sign in. Open the link we sent, or get a new one."
      />
      <div className="space-y-4">
        <StatusBox
          label="Unverified email"
          value={email}
          aside={
            <Link
              href={U.signUp}
              className="text-p4 text-ink flex items-center gap-2 hover:underline"
            >
              <SquarePen aria-hidden className="size-4" />
              Change email
            </Link>
          }
        />
        <ButtonLink
          href={`${U.verifyEmail}?email=${encodeURIComponent(email)}&resent=1`}
        >
          Resend verification email
        </ButtonLink>
        <ButtonLink href={U.signIn} variant="secondary">
          Back to sign in
        </ButtonLink>
      </div>
      <p className="text-p3 text-ink-secondary mt-6">
        Verification links expire after {VERIFY_LINK_HOURS} hours.
      </p>
      <FooterLink text="Wrong account?" href={U.signIn}>
        Use a different email
      </FooterLink>
      <DemoEmailLink href={verifyingUrl(email)}>
        Open the verification link
      </DemoEmailLink>
    </AuthCard>
  );
}

/** Opened from the link in the email: activates the account, then shows "Email Verified". */
export function VerifyingEmailScreen(props: { email?: string }) {
  const email = props.email || fallbackEmail;
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      verifyEmail(email);
      router.replace(`${U.emailVerified}?email=${encodeURIComponent(email)}`);
    }, VERIFYING_MS);
    return () => clearTimeout(timer);
  }, [email, router]);

  return (
    <AuthCard>
      <PageHeader
        title="Verifying Email"
        subtitle="Hang tight — we’re confirming your verification link. This only takes a moment."
      />
      <div className="space-y-6">
        <StatusBox label="Verifying" value={email} />
        <Button disabled>Verifying…</Button>
      </div>
    </AuthCard>
  );
}

/** "Email Verified": the new user is signed in and opens "Get Started". */
export function EmailVerifiedScreen(props: { email?: string }) {
  const email = props.email || fallbackEmail;

  return (
    <AuthCard>
      <PageHeader
        icon={CircleCheck}
        iconTone="success"
        title="Email Verified"
        subtitle="You’re signed in. Let’s create your first chatbot."
      />
      <div className="space-y-6">
        <StatusBox tone="success" label="Verified" value={email} />
        <Button
          onClick={() => {
            // Also here because the demo menu can open this page directly
            verifyEmail(email);
            // Full page load, so the route guard reads the new session cookie
            window.location.assign(GET_STARTED_URL);
          }}
        >
          Create your first chatbot
        </Button>
      </div>
    </AuthCard>
  );
}

/** Expired email verification link. */
export function VerifyLinkExpiredScreen() {
  const [email, setEmail] = useState(fallbackEmail);

  return (
    <AuthCard>
      <PageHeader
        title="Link Expired"
        subtitle="For your security, verification links expire after a short time. Request a new one below."
      />
      <div className="space-y-6">
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error="Your verification link has expired or was already used."
        />
        <ButtonLink
          href={`${U.verifyEmail}?email=${encodeURIComponent(email)}`}
        >
          Resend link
        </ButtonLink>
      </div>
      <FooterLink text="Wrong account?" href={U.signIn}>
        Back to Sign in
      </FooterLink>
    </AuthCard>
  );
}
