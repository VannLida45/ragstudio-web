"use client";

import { useState } from "react";
import { CircleCheck, X } from "lucide-react";

// Copied from the Keycloak theme (src/login/components/success-toast.tsx).

/** Green message at the top of the screen, e.g. "Password updated". */
export function SuccessToast(props: { title: string; children: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div
      role="status"
      className="rounded-input border-success-line bg-success-tint shadow-elevated fixed inset-x-4 top-4 z-10 mx-auto flex max-w-lg items-center gap-3 border px-4 py-3 text-left"
    >
      <CircleCheck aria-hidden className="text-success-text size-6 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-p4 text-success-text font-bold">{props.title}</p>
        <p className="text-p3 text-ink-body mt-0.5">{props.children}</p>
      </div>
      <button
        type="button"
        aria-label="Close message"
        onClick={() => setOpen(false)}
        className="rounded-tag text-ink hover:bg-subtle shrink-0 p-1"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}
