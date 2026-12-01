import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = {
  /**
   * Id of the input inside. Leave it out for a control that labels itself,
   * like our Select, and the label renders as plain text.
   */
  htmlFor?: string;
  label: string;
  required?: boolean;
  /** Explains the field. Replaced by `error` when there is one. */
  hint?: string;
  error?: string;
  /** Character counter on the right of the label, e.g. "16/50". */
  counter?: string;
  /** True when the counter is over the limit, so it turns red. */
  counterOver?: boolean;
  children: React.ReactNode;
  className?: string;
};

/** Label row, the input, then one line of help or the error. */
export function FormField({
  htmlFor,
  label,
  required,
  hint,
  error,
  counter,
  counterOver,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <LabelOrText htmlFor={htmlFor}>
          {label}
          {required && (
            <span className="text-danger-text ml-0.5" aria-hidden>
              *
            </span>
          )}
          {required && <span className="sr-only"> (required)</span>}
        </LabelOrText>
        {counter && (
          <span
            className={cn(
              "text-c1 tabular",
              counterOver ? "text-danger-text" : "text-ink-muted",
            )}
          >
            {counter}
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p className="text-c1 text-danger-text">{error}</p>
      ) : hint ? (
        <p className="text-c1 text-ink-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

/** A real <label> when there is an input id, plain text otherwise. */
function LabelOrText({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  if (htmlFor) return <Label htmlFor={htmlFor}>{children}</Label>;
  return <span className="text-p4 text-ink font-bold">{children}</span>;
}

/**
 * Box with an icon for a setting that cannot be changed. "warning" is the
 * amber version, for a setting with a lasting effect.
 */
export function LockedNote({
  icon,
  tone = "neutral",
  children,
}: {
  icon: React.ReactNode;
  tone?: "neutral" | "warning";
  children: React.ReactNode;
}) {
  if (tone === "warning") {
    return (
      <p className="bg-warning-tint border-warning-line rounded-small text-p3 text-warning-text flex items-start gap-2 border px-4 py-3">
        <span className="mt-0.5 shrink-0">{icon}</span>
        {children}
      </p>
    );
  }

  return (
    <p className="bg-subtle rounded-small text-c1 text-ink-secondary flex items-start gap-2 px-4 py-3">
      <span className="text-ink-muted mt-0.5 shrink-0">{icon}</span>
      {children}
    </p>
  );
}

/** Uppercase mono heading that starts a block of fields. */
export function FieldSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h3 className="text-eyebrow text-ink-muted font-mono uppercase">
          {title}
        </h3>
        {description && (
          <p className="text-c1 text-ink-secondary mt-1">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
