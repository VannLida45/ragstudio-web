import Image from "next/image";
import icon from "@/components/icons/ragstudio-icon-dark.png";
import { cn } from "@/lib/utils";

type LogoLoaderProps = React.ComponentProps<"div"> & {
  /** Read out by screen readers. */
  label?: string;
};

// The RAGStudio logo turning inside a growing and shrinking ring. The animation
// lives in globals.css (section 6).
export function LogoLoader({
  className,
  label = "Loading",
  ...props
}: LogoLoaderProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "relative flex size-20 items-center justify-center",
        className,
      )}
      {...props}
    >
      <svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="logo-loader-ring absolute inset-0 size-full"
      >
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          strokeWidth="3"
          className="stroke-line"
        />
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="logo-loader-arc stroke-ink"
        />
      </svg>
      <Image
        src={icon}
        alt="RAGStudio"
        priority
        className="logo-loader-logo size-11"
      />
    </div>
  );
}
