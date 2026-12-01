import { cn } from "@/lib/utils";

/**
 * One grey loading block with a light sweeping over it (same look as the
 * user dashboard skeleton). Set its size and shape with `className`,
 * for example "h-5 w-36" or "rounded-pill h-8 w-20". Hidden from screen
 * readers: put `role="status"` and `aria-busy` on the screen around it.
 *
 * It is a `<span>` (shown as a block), not a `<div>`, so it can also sit
 * inside text such as a `<p>` without a hydration error.
 */
export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="skeleton"
      className={cn(
        "bg-skeleton skeleton-shimmer rounded-tag block",
        className,
      )}
    />
  );
}
