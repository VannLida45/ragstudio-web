import { CountUp } from "@/components/ui/count-up";
import type { LucideIcon } from "lucide-react";

type Tone = "info" | "success" | "accent";

const cardTone: Record<Tone, string> = {
  info: "bg-info-tint",
  success: "bg-success-tint",
  accent: "bg-accent-tint",
};

const iconTone: Record<Tone, string> = {
  info: "text-info-text",
  success: "text-success-text",
  accent: "text-accent",
};

type StatDetail = {
  label: string;
  value: React.ReactNode;
};

type StatCardProps = {
  title: string;
  icon: LucideIcon;
  tone: Tone;
  badge?: React.ReactNode;
  value: React.ReactNode;
  unit: string;
  details: StatDetail[];
};

/** Tinted summary card: big number on top, two small stat boxes below (one box fills the row). */
export function StatCard({
  title,
  icon: Icon,
  tone,
  badge,
  value,
  unit,
  details,
}: StatCardProps) {
  return (
    <section
      className={`rounded-card-sm border-line border p-6 ${cardTone[tone]}`}
    >
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-10 shrink-0 items-center justify-center">
          <Icon className={`size-5 ${iconTone[tone]}`} aria-hidden />
        </span>
        <h2 className="text-p2 text-ink">{title}</h2>
        {badge && <span className="ml-auto">{badge}</span>}
      </div>

      <p className="mt-5 flex items-baseline gap-3">
        <span className="text-h2 text-ink tabular">
          <CountUp value={value} />
        </span>
        <span className="text-p3 text-ink-secondary">{unit}</span>
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        {details.map((detail) => (
          <div
            key={detail.label}
            className="bg-card rounded-small flex flex-col-reverse px-4 py-3 only:col-span-2"
          >
            <dt className="text-c1 text-ink-secondary">{detail.label}</dt>
            <dd className="text-s1 text-ink tabular">{detail.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Small white pill in the card's top right corner ("8.2%", "Live", "Indexed"). */
export function StatBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-card rounded-pill text-c2 text-success-text inline-flex items-center gap-1 px-3 py-1">
      {children}
    </span>
  );
}
