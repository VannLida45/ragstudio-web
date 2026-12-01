import { cn } from "@/lib/utils";

type LegendItem = {
  label: string;
  /** Tailwind class for the color swatch, e.g. "bg-accent". */
  dot?: string;
  /** Show a dashed line instead of a solid one (for "Previous" lines). */
  dashed?: boolean;
  /** Show a short line instead of a square dot (for line charts). */
  line?: boolean;
};

/** White card with a title, a short description and an optional legend on the right. */
export function ChartCard({
  title,
  description,
  legend,
  className,
  children,
}: {
  title: string;
  description: string;
  legend?: LegendItem[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "bg-card rounded-card-sm border-line shadow-subtle flex flex-col border p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h3 className="text-s1 text-ink">{title}</h3>
          <p className="text-p3 text-ink-secondary">{description}</p>
        </div>

        {legend && (
          <ul className="text-c2 text-ink-body flex flex-wrap items-center gap-4 pt-1">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                {item.dashed ? (
                  <span
                    className="border-ink-muted w-4 border-t-2 border-dashed"
                    aria-hidden
                  />
                ) : item.line ? (
                  <span className={cn("rounded-pill h-0.5 w-4", item.dot)} aria-hidden />
                ) : (
                  <span className={cn("rounded-xs size-2.5", item.dot)} aria-hidden />
                )}
                {item.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex-1">{children}</div>
    </section>
  );
}
