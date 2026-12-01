import { cn } from "@/lib/utils";

// One wedge of the ring, pointing up. The other eleven are the same shape
// rotated around the middle (50 50). The round corners come from the stroke.
const WEDGE =
  "M40.44 5A46 46 0 0 1 59.56 5L54.22 23.33A27 27 0 0 0 45.78 23.33Z";

// Opacity per wedge, from the top one and going clockwise. The solid wedge
// leads and the others fade out behind it.
const WEDGE_OPACITY = [
  1, 0.1, 0.15, 0.21, 0.27, 0.34, 0.42, 0.5, 0.58, 0.68, 0.78, 0.88,
];

type SpinnerProps = React.ComponentProps<"span"> & {
  /** Read out by screen readers. Pass "" when the text is already elsewhere. */
  label?: string;
};

// Turning ring of 12 wedges. It takes its colour from the text colour, so it
// is dark in light mode and light in dark mode.
export function Spinner({ className, label = "Loading", ...props }: SpinnerProps) {
  return (
    <span role="status" {...props}>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cn("ring-spinner text-ink size-10", className)}
      >
        {WEDGE_OPACITY.map((opacity, index) => (
          <path
            key={index}
            d={WEDGE}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
            opacity={opacity}
            transform={`rotate(${index * 30} 50 50)`}
          />
        ))}
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
