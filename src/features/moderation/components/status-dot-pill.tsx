import type { PillTone } from "@/components/ui/status-pill";
import { cn } from "@/lib/utils";

const toneClass: Record<PillTone, string> = {
  success: "bg-success-tint text-success-text",
  warning: "bg-warning-tint text-warning-text",
  alert: "bg-alert-tint text-alert-text",
  danger: "bg-danger-tint text-danger-text",
  info: "bg-info-tint text-info-text",
  neutral: "bg-neutral-tint text-neutral-text",
};

/** Rounded label with a dot, e.g. "● Active". Used in the moderation pop-ups. */
export function StatusDotPill({
  tone,
  children,
}: {
  tone: PillTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "rounded-pill text-c1 inline-flex items-center gap-1.5 border border-current/30 px-2.5 py-0.5 font-bold",
        toneClass[tone],
      )}
    >
      <span className="rounded-pill size-1.5 bg-current" aria-hidden />
      {children}
    </span>
  );
}
