"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { FlaskConical, X } from "lucide-react";
import {
  DEMO_ACCOUNTS,
  DEMO_MFA_CODE,
  DEMO_PASSWORD,
  DEMO_SOCIAL,
  DEMO_URLS as U,
} from "@/constants/auth-demo";
import { cn } from "@/lib/utils";

// Copied from the Keycloak theme (src/login/preview-menu.tsx).
// A "Demo · mock data" button that lists every demo screen, so each one can be
// opened directly, even screens that real users only reach from an email.

const SCREENS: { group: string; items: { label: string; href: string }[] }[] = [
  {
    group: "Sign in",
    items: [
      { label: "Sign in", href: U.signIn },
      { label: "Wrong password", href: `${U.signIn}?state=wrong-password` },
      { label: "Locked", href: `${U.signIn}?state=locked` },
      { label: "Verify your email first", href: U.verifyFirst },
      { label: "Account suspended", href: U.accountSuspended },
      { label: "Account pending deletion", href: U.pendingDeletion },
    ],
  },
  {
    group: "Google and GitHub",
    items: [
      { label: "Google sign-in failed", href: `${U.signIn}?state=google-failed` },
      { label: "GitHub sign-in failed", href: `${U.signIn}?state=github-failed` },
      {
        label: "No account found (Google)",
        href: `${U.noAccount}?provider=google&email=${DEMO_SOCIAL.google.email}`,
      },
      {
        label: "No account found (GitHub)",
        href: `${U.noAccount}?provider=github&email=${DEMO_SOCIAL.github.email}`,
      },
      {
        label: "Link account (Google)",
        href: `${U.linkAccount}?provider=google&email=${DEMO_SOCIAL.google.email}`,
      },
    ],
  },
  {
    group: "Sign up",
    items: [
      { label: "Sign up", href: U.signUp },
      { label: "Verify email", href: U.verifyEmail },
      { label: "New link sent", href: `${U.verifyEmail}?resent=1` },
      { label: "Verifying email", href: U.verifyingEmail },
      { label: "Email verified", href: U.emailVerified },
      { label: "Verify link expired", href: U.verifyLinkExpired },
    ],
  },
  {
    group: "Forgot password",
    items: [
      { label: "Forgot password", href: U.forgotPassword },
      { label: "Check your email", href: U.checkEmail },
      { label: "Reset password", href: U.resetPassword },
      { label: "Reset link expired", href: U.resetLinkExpired },
    ],
  },
  {
    group: "Admin",
    items: [
      { label: "Admin sign-in", href: U.adminSignIn },
      { label: "Admin: locked", href: `${U.adminSignIn}?state=locked` },
      { label: "Set up authenticator", href: U.mfaSetup },
      { label: "Enter verification code", href: U.mfa },
    ],
  },
  {
    group: "Other",
    items: [
      { label: "Page expired", href: U.pageExpired },
      { label: "Something went wrong", href: U.error },
      {
        label: "Error: sign-in not available",
        href: `${U.error}?type=setup-problem`,
      },
      { label: "Error: cookies turned off", href: `${U.error}?type=cookies` },
      { label: "Error: sign-in timed out", href: `${U.error}?type=timed-out` },
    ],
  },
];

export function DemoMenu() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = search ? `${pathname}?${search}` : pathname;

  // Escape closes the menu and puts focus back on the button
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2 text-left">
      {open && (
        <nav
          id="demo-menu"
          aria-label="Demo screens"
          className="rounded-card-sm border-line bg-card shadow-elevated max-h-[70vh] w-72 overflow-y-auto border p-3"
        >
          <p className="text-c1 text-ink-secondary px-2 pb-2">
            Mock data only. Nothing here signs you in for real.
          </p>
          {SCREENS.map(({ group, items }) => (
            <div key={group} className="py-1">
              <p className="text-eyebrow text-ink-muted px-2 py-1 font-mono uppercase">
                {group}
              </p>
              <ul>
                {items.map((item) => {
                  const isCurrent = item.href === current;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={cn(
                          "rounded-small text-p3 text-ink-body hover:bg-subtle block px-2 py-1.5",
                          isCurrent && "bg-subtle text-ink font-semibold",
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="border-line text-c1 text-ink-secondary space-y-1 border-t px-2 pt-2">
            <p>Demo accounts (password {DEMO_PASSWORD}):</p>
            {DEMO_ACCOUNTS.map((a) => (
              <p key={a.email} className="text-ink font-mono">
                {a.email}
              </p>
            ))}
            <p>Authenticator code: {DEMO_MFA_CODE}</p>
            <p>
              5 wrong passwords lock the account for 1 minute. Each wrong
              password after that adds 1 minute, up to 15.
            </p>
            <p>
              Google asks to link {DEMO_SOCIAL.google.email}. GitHub has no
              account until you sign up with it.
            </p>
          </div>
        </nav>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="demo-menu"
        onClick={() => setOpen((o) => !o)}
        className="rounded-pill bg-inverse text-c2 text-on-inverse shadow-elevated flex items-center gap-2 px-4 py-2 hover:opacity-90"
      >
        {open ? (
          <X aria-hidden className="size-4" />
        ) : (
          <FlaskConical aria-hidden className="size-4" />
        )}
        Demo · mock data
      </button>
    </div>
  );
}
