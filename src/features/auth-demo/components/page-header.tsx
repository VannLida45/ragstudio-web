import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Copied from the Keycloak theme (src/login/components/page-header.tsx).

type Tone = "accent" | "success" | "danger" | "inverse";

const toneClasses: Record<Tone, string> = {
  accent: "bg-accent-tint text-accent",
  success: "bg-success-text text-on-inverse",
  danger: "bg-danger text-on-inverse",
  inverse: "bg-inverse text-on-inverse",
};

/** Icon tile (or small eyebrow label) + big title + subtitle at the top of a card. */
export function PageHeader(props: {
  title: string;
  /** Small mono label above the title, e.g. "Admin console" */
  eyebrow?: string;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  iconTone?: Tone;
  align?: "center" | "left";
}) {
  const {
    title,
    eyebrow,
    subtitle,
    icon: Icon,
    iconTone = "accent",
    align = "center",
  } = props;

  return (
    <header
      className={cn(
        "mb-6 tall:sm:mb-8",
        align === "center" ? "text-center" : "text-left",
      )}
    >
      {Icon && (
        <div
          aria-hidden
          className={cn(
            "rounded-input mb-5 inline-flex size-12 items-center justify-center sm:size-14",
            toneClasses[iconTone],
          )}
        >
          <Icon className="size-6" strokeWidth={1.75} />
        </div>
      )}
      {eyebrow && (
        <p className="text-eyebrow text-ink-secondary mb-4 font-mono uppercase">
          {eyebrow}
        </p>
      )}
      <h1 className="text-h5 sm:text-h3 font-extrabold sm:font-extrabold">
        {title}
      </h1>
      {subtitle && (
        <p className="text-p3 text-ink-secondary sm:text-p1 mt-2">{subtitle}</p>
      )}
    </header>
  );
}
