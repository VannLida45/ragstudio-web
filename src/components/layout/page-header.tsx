import { ToggleTheme } from "@/components/ui/toggle-theme";

/** Top bar of an app page: title and a short description on the left, light/dark switch on the right (same as the landing page). */
export function PageHeader({
  title,
  description,
  className = "",
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    // Sticky: -mx-8 -mt-8 cancel the p-8 on <main> so the bar spans the full width.
    <header
      className={`border-line bg-card sticky top-0 z-10 -mx-8 -mt-8 flex items-center justify-between gap-4 border-b px-8 pt-3 pb-4 ${className}`}
    >
      <div className="min-w-0">
        <h1 className="text-s1 text-ink">{title}</h1>
        {description && (
          <p className="text-c1 text-ink-secondary">{description}</p>
        )}
      </div>
      {/* -mt-3 -mb-4 cancel the bar's padding, so the switch is centred on the
          whole bar (the middle of the two text lines), not on the line boxes. */}
      <div className="-mt-3 -mb-4 flex shrink-0 items-center self-stretch">
        <ToggleTheme />
      </div>
    </header>
  );
}
