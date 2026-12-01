"use client";

import { Card } from "@heroui/react";
import { cn } from "@/lib/utils";
import { cardStyles } from "@/features/account/styles";

/** White card with a title and a short description (HeroUI Card). */
export function AccountCard({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  /** Shown on the right of the title. */
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card render={(props) => <section {...props} />} className={cn(cardStyles, className)}>
      <div className="flex items-start justify-between gap-4">
        {/* Classes go in `render` with our cn(). HeroUI's own className merge
            does not know our tokens and drops text-s1 when text-ink is also set.
            font-bold: HeroUI's font-medium would win over the weight of text-s1. */}
        <Card.Header>
          <Card.Title
            render={(props) => <h2 {...props} className={cn(props.className, "text-s1 text-ink font-bold")} />}
          >
            {title}
          </Card.Title>
          {description && (
            <Card.Description
              render={(props) => (
                <p {...props} className={cn(props.className, "text-p3 text-ink-secondary mt-1")} />
              )}
            >
              {description}
            </Card.Description>
          )}
        </Card.Header>
        {action}
      </div>
      {children}
    </Card>
  );
}

/** Label on the left, value on the right, with a line above. */
export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-line flex items-center justify-between gap-4 border-t py-4">
      <dt className="text-p4 text-ink">{label}</dt>
      <dd className="text-p3 text-ink-secondary text-right">{children}</dd>
    </div>
  );
}

/** Icon in a circle, used at the start of a setting row. */
export function RowIcon({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warning" | "danger";
  children: React.ReactNode;
}) {
  const toneClass = {
    neutral: "bg-muted text-ink-secondary",
    success: "bg-success-tint text-success-text",
    warning: "bg-warning-tint text-warning-text",
    danger: "bg-danger-tint text-danger-text",
  }[tone];

  return (
    <span
      aria-hidden
      className={cn(
        "rounded-pill flex size-12 shrink-0 items-center justify-center [&_svg]:size-5",
        toneClass,
      )}
    >
      {children}
    </span>
  );
}
