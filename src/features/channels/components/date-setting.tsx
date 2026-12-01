"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { fieldStyles, labelStyles } from "../styles";

/**
 * Date and time field, built on the shadcn/ui Input the rest of the app uses
 * rather than the HeroUI one. The browser supplies the calendar.
 */
export function DateSetting({
  label,
  value,
  onChange,
  isInvalid,
  className,
}: {
  label: string;
  /** "YYYY-MM-DDTHH:mm", the value a datetime-local input takes. */
  value: string;
  onChange: (value: string) => void;
  isInvalid?: boolean;
  className?: string;
}) {
  const id = useId();

  return (
    <div className={cn("block", className)}>
      <label htmlFor={id} className={labelStyles}>
        {label}
      </label>
      <Input
        id={id}
        type="datetime-local"
        value={value}
        aria-invalid={isInvalid}
        onChange={(event) => onChange(event.target.value)}
        // fieldStyles gives it the same box as the fields beside it. The last
        // two swap shadcn's own invalid colours for our danger token.
        className={cn(
          fieldStyles,
          "aria-invalid:border-danger-text aria-invalid:ring-0",
        )}
      />
    </div>
  );
}
