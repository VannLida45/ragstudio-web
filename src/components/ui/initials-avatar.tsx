"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** Rounded square avatar showing the first letters of a name. */
export function InitialsAvatar({
  name,
  size = "default",
  muted = false,
  initials: override,
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "default" | "lg";
  /** Grey instead of the inverse block, e.g. for a chatbot you cannot open. */
  muted?: boolean;
  /** Use these letters instead of the ones taken from the name. */
  initials?: string;
  className?: string;
}) {
  return (
    <Avatar size={size} className={cn("rounded-small", className)}>
      <AvatarFallback
        className={cn(
          "rounded-small text-c2",
          muted ? "bg-muted text-ink-muted" : "bg-inverse text-on-inverse",
        )}
      >
        {override ?? initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
