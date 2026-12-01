"use client";

import { Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StopButtonProps = {
  onStop: () => void;
  /** Read by screen readers, e.g. "Stop answering". */
  label: string;
  size?: "icon" | "icon-lg";
  className?: string;
};

/**
 * Takes the Send button's place while the chatbot is answering: a turning
 * ring shows it is still working, and pressing it stops the answer. Shared by
 * the Playground, the public link and the widget.
 */
export function StopButton({
  onStop,
  label,
  size = "icon",
  className,
}: StopButtonProps) {
  return (
    <Button
      type="button"
      size={size}
      onClick={onStop}
      aria-label={label}
      title={label}
      className={cn("relative", className)}
    >
      <span
        aria-hidden
        className="absolute inset-1 animate-spin rounded-full border-2 border-current/25 border-t-current motion-reduce:animate-none"
      />
      <Square aria-hidden className="size-3" fill="currentColor" />
    </Button>
  );
}
