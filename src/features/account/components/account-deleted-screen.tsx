"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import logoDark from "@/components/icons/ragstudio-logo-dark.png";
import logoLight from "@/components/icons/ragstudio-logo-light.png";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/features/account/styles";
import { DetailRow } from "./account-card";
import { AccountPill } from "./on-off-pill";

const noopSubscribe = () => () => {};

/** "Nov 10, 2026", plus the time once it can use the browser's time zone. */
function formatDeleteOn(iso: string, withTime: boolean) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (!withTime) return day;
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

/** Shown once, right after the user deletes their account and is signed out. */
export function AccountDeletedScreen({
  email,
  deleteOn,
  restoreHref,
}: {
  email: string;
  /** ISO date and time of the permanent deletion. */
  deleteOn: string;
  /** Where "Restore account" goes. */
  restoreHref: string;
}) {
  // false on the server and during hydration, true after.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  return (
    <div className="bg-page flex min-h-dvh flex-col">
      <header className="px-6 pt-6">
        <Image src={logoLight} alt="RAGStudio" priority className="h-9 w-auto dark:hidden" />
        <Image src={logoDark} alt="RAGStudio" priority className="hidden h-9 w-auto dark:block" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <section className="bg-card rounded-card border-line shadow-elevated w-full max-w-xl border p-7 text-center sm:p-9">
          <span
            aria-hidden
            className="bg-danger-text/20 text-danger-text rounded-pill mx-auto flex size-14 items-center justify-center"
          >
            <Trash2 className="size-6" />
          </span>
          <h1 className="text-h4 text-ink mt-5">Your account is scheduled for deletion</h1>
          <p className="text-p3 text-ink-body mt-3">
            We&apos;ve signed you out and taken your chatbots offline. We sent a confirmation
            to {email}.
          </p>

          <dl className="border-line rounded-card-sm mt-6 border px-5 text-left [&>div:first-child]:border-t-0">
            <DetailRow label="Status">
              <AccountPill tone="danger">Pending</AccountPill>
            </DetailRow>
            <DetailRow label="Permanent deletion">
              <time dateTime={deleteOn}>{formatDeleteOn(deleteOn, hydrated)}</time>
            </DetailRow>
            <DetailRow label="Changed your mind?">Restore before then</DetailRow>
          </dl>

          {/* A plain link: the sign-in route goes on to Keycloak. */}
          <a
            href={restoreHref}
            className={cn(
              buttonStyles.primary,
              "text-btn-md mt-6 inline-flex h-12 w-full items-center justify-center",
            )}
          >
            Restore account
          </a>
        </section>
      </main>
    </div>
  );
}
