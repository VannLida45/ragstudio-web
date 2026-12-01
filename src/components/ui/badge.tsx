import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

// shadcn/ui Badge, restyled with our status tokens. The variants are the
// status tones used across the app, not shadcn's defaults.
const badgeVariants = cva(
  "rounded-pill text-c3 inline-flex w-fit shrink-0 items-center justify-center gap-1 px-2 py-0.5 whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "bg-neutral-tint text-neutral-text",
        success: "bg-success-tint text-success-text",
        warning: "bg-warning-tint text-warning-text",
        alert: "bg-alert-tint text-alert-text",
        danger: "bg-danger-tint text-danger-text",
        info: "bg-info-tint text-info-text",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export type BadgeTone = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
