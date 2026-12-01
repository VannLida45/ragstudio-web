import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui Textarea, restyled with our tokens.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "rounded-input border-line bg-card text-p3 text-ink placeholder:text-ink-muted field-sizing-content min-h-24 w-full border px-4 py-3 outline-none transition-[color,border-color,box-shadow]",
        // Focus is the purple accent, same as Input, never the black line token.
        "focus-visible:border-accent focus-visible:ring-accent/30 focus-visible:ring-[3px]",
        "disabled:bg-disabled disabled:text-ink-disabled disabled:cursor-not-allowed",
        // Invalid wins over focus: a box the owner is still typing in keeps
        // its red line instead of turning purple.
        "aria-invalid:border-danger",
        "aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:ring-danger/30",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
