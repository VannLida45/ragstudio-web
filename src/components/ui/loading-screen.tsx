import { cn } from "@/lib/utils";
import { LogoLoader } from "@/components/ui/logo-loader";

type LoadingScreenProps = React.ComponentProps<"div"> & {
  /** Read out by screen readers while the page loads. */
  label?: string;
  /** true fills the whole window (pages with no sidebar or header). */
  fullscreen?: boolean;
};

// The loading state every page shows while it loads: the logo loader,
// centred in the space the page will fill.
export function LoadingScreen({
  className,
  label = "Loading",
  fullscreen = false,
  ...props
}: LoadingScreenProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center",
        // flex-1 fills the height left under the sidebar or header, so the loader
        // sits in the middle of the screen. min-h-96 is the floor when the
        // parent is not a flex column and cannot be filled.
        fullscreen ? "bg-card min-h-dvh" : "min-h-96 flex-1",
        className,
      )}
      {...props}
    >
      <LogoLoader label={label} />
    </div>
  );
}
