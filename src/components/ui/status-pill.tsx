import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type PillTone =
  | "success"
  | "warning"
  | "alert"
  | "danger"
  | "info"
  | "neutral";

// Tint inside, the tone's own colour as the ring. The ring is stronger than
// the text so the pill keeps its shape on a white row.
const toneClass: Record<PillTone, string> = {
  success: "bg-success-tint text-success-text border-success/60",
  warning: "bg-warning-tint text-warning-text border-warning/70",
  alert: "bg-alert-tint text-alert-text border-alert/60",
  danger: "bg-danger-tint text-danger-text border-danger/40",
  info: "bg-info-tint text-info-text border-info-text/30",
  neutral: "bg-neutral-tint text-neutral-text border-neutral-text/30",
};

type StatusPillProps = {
  tone: PillTone;
  /** Shown before the label. */
  icon?: LucideIcon;
  /** Reads as normal text instead of the mono uppercase label. */
  plain?: boolean;
  children: React.ReactNode;
  className?: string;
};

/** Small status label (ACTIVE, PAUSED, OPEN, ...). The tone map lives in constants/. */
export function StatusPill({
  tone,
  icon: Icon,
  plain = false,
  children,
  className,
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "rounded-pill inline-flex items-center justify-center border",
        plain
          ? "text-c1 gap-1 px-2 py-0.5"
          : "text-c2 min-w-20 gap-1.5 px-3 py-1 font-mono tracking-widest uppercase",
        toneClass[tone],
        className,
      )}
    >
      {Icon && (
        <Icon
          className={cn("shrink-0", plain ? "size-3" : "size-3.5")}
          aria-hidden
        />
      )}
      {children}
    </span>
  );
}
