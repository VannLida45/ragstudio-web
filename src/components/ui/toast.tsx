"use client";

import { useEffect } from "react";
import { Check, X } from "lucide-react";

type ToastProps = {
  title: string;
  description?: string;
  onClose: () => void;
  /** Closes by itself after this many ms. */
  duration?: number;
  /** Where it sits on the screen. */
  placement?: "top" | "bottom";
  /** "right" puts it in the corner instead of the middle. */
  align?: "center" | "right";
  /** "dark" is the inverse block, used on the guest chat. */
  variant?: "light" | "dark";
  /** Hides the close button (for a short message that closes itself). */
  dismissible?: boolean;
};

/** Short success message. Render it only while it should show. */
export function Toast({
  title,
  description,
  onClose,
  duration = 4000,
  placement = "top",
  align = "center",
  variant = "light",
  dismissible = true,
}: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const dark = variant === "dark";

  return (
    <div
      role="status"
      className={`rounded-small shadow-elevated fixed z-50 flex items-center gap-3 py-3 pr-3 pl-3 ${
        align === "right" ? "right-8" : "left-1/2 -translate-x-1/2"
      } ${
        placement === "top"
          ? "top-20"
          : // Clear of the chat composer when it sits in the middle.
            align === "right"
            ? "bottom-8"
            : "bottom-28"
      } ${
        dark ? "bg-toast text-on-toast" : "border-line bg-card border"
      }`}
    >
      <span
        className={`rounded-pill flex size-9 shrink-0 items-center justify-center ${
          dark ? "bg-success text-white" : "bg-success-tint text-success-text"
        }`}
      >
        <Check aria-hidden className={dark ? "size-4" : "size-5"} />
      </span>
      <div className="pr-3">
        <p className={`text-p4 ${dark ? "" : "text-ink"}`}>{title}</p>
        {description && (
          <p className={`text-c1 ${dark ? "opacity-80" : "text-ink-body"}`}>
            {description}
          </p>
        )}
      </div>
      {dismissible && (
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className={`flex h-8 items-center border-l pl-3 ${
            dark
              ? "border-on-toast/20 opacity-70 hover:opacity-100"
              : "border-line text-ink-secondary hover:text-ink"
          }`}
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
