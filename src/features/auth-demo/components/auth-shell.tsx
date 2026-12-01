import type { ReactNode } from "react";

// Copied from the Keycloak theme (src/login/components/page-shell.tsx).

/** Lavender background with soft blobs, behind every demo auth screen. */
export function AuthShell(props: { children: ReactNode }) {
  return (
    <div className="bg-auth relative isolate min-h-dvh overflow-hidden">
      {/* Soft blobs behind the card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-auth-blob absolute -top-24 left-1/6 size-96 rounded-full opacity-80 blur-3xl" />
        <div className="bg-auth-blob absolute right-1/12 -bottom-32 size-112 rounded-full opacity-70 blur-3xl" />
        <div className="bg-card absolute bottom-1/10 left-1/12 size-80 rounded-full opacity-60 blur-3xl" />
      </div>
      {props.children}
    </div>
  );
}
