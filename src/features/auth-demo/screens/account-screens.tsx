"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, TriangleAlert, Undo2 } from "lucide-react";
import { USER_HOME_URL } from "@/constants/auth";
import {
  DELETION_GRACE_DAYS,
  DEMO_PROVIDER_NAMES,
  DEMO_SUSPENSION,
  type DemoProvider,
  DEMO_URLS as U,
  SUPPORT_URL,
} from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { Button, ButtonLink } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { PageHeader } from "../components/page-header";
import { StatusBox } from "../components/status-box";
import { accountName, restoreAccount, setDemoSession } from "../lib/demo-accounts";

// Copies of the Keycloak theme's account pages (account-suspended.tsx,
// account-pending-deletion.tsx, no-account-found.tsx).

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Shown instead of signing in when the account is suspended. */
export function AccountSuspendedScreen(props: { email?: string }) {
  const { email } = props;
  const suspendedAt = new Date(DEMO_SUSPENSION.suspendedAt);

  return (
    <AuthCard>
      <PageHeader
        icon={TriangleAlert}
        iconTone="danger"
        title="Account Suspended"
        subtitle="An administrator suspended your account, so you can’t sign in right now. Your published chatbots are offline."
      />
      <div className="space-y-6">
        <StatusBox
          tone="danger"
          label="Reason from admin"
          value={DEMO_SUSPENSION.reason}
          aside={
            <time
              dateTime={DEMO_SUSPENSION.suspendedAt}
              className="text-p4 text-ink"
            >
              {formatDate(suspendedAt)}
            </time>
          }
        />
        <ButtonLink href={U.signIn}>Back to sign in</ButtonLink>
      </div>
      <p className="text-p3 text-ink-secondary mt-6">
        To appeal, reply to the suspension email we sent to{" "}
        {email || "your email address"}.
      </p>
      <FooterLink text="Questions?" href={SUPPORT_URL}>
        Contact support
      </FooterLink>
    </AuthCard>
  );
}

/** Shortest time the "Restoring" screen stays up, so it does not just flash. */
const RESTORING_MIN_MS = 1000;

/** Shown after signing in when the account is waiting to be deleted. */
export function PendingDeletionScreen(props: { email?: string }) {
  const email = props.email || "deleting@ragstudio.demo";
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);
  const deleteOn = new Date();
  deleteOn.setDate(deleteOn.getDate() + DELETION_GRACE_DAYS);

  function restore() {
    setRestoring(true);
    // MOCK: the real restore is a Gateway call (status ACTIVE, chatbots PAUSED)
    restoreAccount(email);
    setDemoSession({ email, name: accountName(email), role: "user" });
    setTimeout(() => router.push(USER_HOME_URL), RESTORING_MIN_MS);
  }

  if (restoring) {
    return (
      <AuthCard>
        <div role="status">
          <RoundIcon tone="accent" icon={RotateCcw} />
          <PageHeader
            title="Restoring your account…"
            subtitle="This usually takes a few seconds. Please keep this page open."
          />
          <div
            role="progressbar"
            aria-label="Restoring your account"
            className="bg-muted rounded-pill mb-6 h-1.5 overflow-hidden"
          >
            <div className="bg-inverse rounded-pill h-full w-3/5 animate-pulse" />
          </div>
          <Button disabled>Restoring…</Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <RoundIcon tone="warning" icon={Undo2} />
      <PageHeader
        title="Restore your account?"
        subtitle="Your account is scheduled for deletion. Restore it now to keep your chatbots, documents and conversation logs."
      />
      <dl className="rounded-input border-line mb-6 border px-5 text-left">
        <Row label="Account">{email}</Row>
        <Row label="Deletion date">
          <time dateTime={deleteOn.toISOString().slice(0, 10)}>{formatDate(deleteOn)}</time>
          {` · ${DELETION_GRACE_DAYS} days left`}
        </Row>
        <Row label="Chatbots after restore">
          <span className="bg-warning-tint text-warning-text rounded-pill text-c3 border border-current/30 px-1.5 py-0.5 font-mono uppercase">
            Paused
          </span>
        </Row>
      </dl>
      <div className="space-y-4">
        <Button onClick={restore}>Restore account</Button>
        <ButtonLink href={U.signIn} variant="secondary">
          Not now, sign out
        </ButtonLink>
      </div>
      <FooterLink text="Questions?" href={SUPPORT_URL}>
        Contact support
      </FooterLink>
    </AuthCard>
  );
}

function RoundIcon(props: { tone: "warning" | "accent"; icon: typeof Undo2 }) {
  const { tone, icon: Icon } = props;
  return (
    <span
      aria-hidden
      className={`rounded-pill mx-auto mb-5 flex size-14 items-center justify-center ${
        tone === "warning" ? "bg-warning-tint text-warning-text" : "bg-accent-tint text-accent"
      }`}
    >
      <Icon className="size-6" />
    </span>
  );
}

function Row(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-line flex items-center justify-between gap-4 border-t py-3 first:border-t-0">
      <dt className="text-p4 text-ink">{props.label}</dt>
      <dd className="text-p3 text-ink-secondary min-w-0 text-right break-words">{props.children}</dd>
    </div>
  );
}

/** Signing in with Google or GitHub when no RAGStudio account uses it. */
export function NoAccountScreen(props: {
  provider: DemoProvider;
  email?: string;
}) {
  const { email } = props;
  const provider = DEMO_PROVIDER_NAMES[props.provider];

  return (
    <AuthCard>
      <PageHeader
        align="left"
        title="No Account Found"
        subtitle={`There’s no RAGStudio account for this ${provider} account yet. Please sign up first.`}
      />
      <div className="space-y-4">
        {email && (
          <StatusBox
            tone="danger"
            label={`${provider} account`}
            value={email}
          />
        )}
        <ButtonLink href={U.signUp}>Sign up</ButtonLink>
        <ButtonLink href={U.signIn} variant="secondary">
          Back to sign in
        </ButtonLink>
      </div>
      <FooterLink text="Wrong account?" href={U.signIn}>
        Use a different {provider} account
      </FooterLink>
    </AuthCard>
  );
}
