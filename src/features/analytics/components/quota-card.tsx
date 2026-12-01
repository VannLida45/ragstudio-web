import type { LucideIcon } from "lucide-react";
import { QUOTA_WARNING_PERCENT } from "@/constants/chatbot";
import { cn } from "@/lib/utils";

type Tone = "accent" | "info" | "warning";

// Card background, ring/bar color and percent text color for each tone.
const toneClass: Record<Tone, { card: string; fill: string; stroke: string; text: string }> = {
  accent: { card: "bg-accent-tint", fill: "bg-accent", stroke: "stroke-accent", text: "text-accent" },
  info: { card: "bg-info-tint", fill: "bg-info-text", stroke: "stroke-info-text", text: "text-info-text" },
  warning: { card: "bg-warning-tint", fill: "bg-warning", stroke: "stroke-warning", text: "text-warning-text" },
};

type QuotaCardProps = {
  title: string;
  icon: LucideIcon;
  tone: "accent" | "info";
  used: number;
  quota: number;
  /** Big number, e.g. "3" or "1.8". */
  usedLabel: string;
  /** Text after the big number, e.g. "/ 5 chatbots". */
  quotaLabel: string;
  /** Right side text, e.g. "2 remaining on your plan". */
  note: string;
  /** "segments": one block per item (chatbots). "bar": one long bar (storage). */
  meter: "segments" | "bar";
};

/** Plan usage card: ring with the percent, big used / quota number, and a meter. Turns yellow from 80%. */
export function QuotaCard({
  title,
  icon: Icon,
  tone,
  used,
  quota,
  usedLabel,
  quotaLabel,
  note,
  meter,
}: QuotaCardProps) {
  const percent = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0;
  const colors = toneClass[percent >= QUOTA_WARNING_PERCENT ? "warning" : tone];

  return (
    <section className={cn("rounded-card-sm border-line border p-6", colors.card)}>
      <div className="flex items-center gap-4">
        <span className="bg-card rounded-small flex size-14 shrink-0 items-center justify-center">
          <Icon className={cn("size-6", colors.text)} aria-hidden />
        </span>
        <h2 className="text-h5 text-ink">{title}</h2>
        <PercentRing percent={percent} className="ml-auto" stroke={colors.stroke} text={colors.text} />
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="text-h1 text-ink tabular">{usedLabel}</span>
          <span className="text-h5 text-ink-body">{quotaLabel}</span>
        </p>
        <p className="text-p2 text-ink-body">{note}</p>
      </div>

      {meter === "segments" ? (
        <div className="mt-6 flex gap-2" aria-hidden>
          {Array.from({ length: quota }, (_, i) => (
            <span
              key={i}
              className={cn("rounded-pill h-3 flex-1", i < used ? colors.fill : "bg-card")}
            />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-pill mt-6 h-3 overflow-hidden" aria-hidden>
          <div className={cn("rounded-pill h-full", colors.fill)} style={{ width: `${percent}%` }} />
        </div>
      )}
    </section>
  );
}

/** Donut ring with the percent in the middle. */
function PercentRing({
  percent,
  stroke,
  text,
  className,
}: {
  percent: number;
  stroke: string;
  text: string;
  className?: string;
}) {
  return (
    <div className={cn("relative size-18 shrink-0", className)}>
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15" className="fill-card stroke-card" strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r="15"
          pathLength={100}
          strokeDasharray={`${percent} 100`}
          strokeLinecap="round"
          strokeWidth="4"
          className={cn("fill-none", stroke)}
        />
      </svg>
      <span className={cn("text-s2 absolute inset-0 flex items-center justify-center", text)}>
        {percent}%
      </span>
    </div>
  );
}
