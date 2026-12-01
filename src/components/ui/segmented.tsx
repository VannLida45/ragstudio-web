"use client";

import { ToggleGroup } from "radix-ui";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Icon-only option. The label is then read by screen readers only. */
  icon?: LucideIcon;
};

type SegmentedProps<T extends string> = {
  /** Read by screen readers. Not shown on screen. */
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /**
   * "default" is the bordered row with a black chip (forms).
   * "subtle" is the grey track with a white chip (chart range switch).
   */
  variant?: "default" | "subtle";
  className?: string;
};

const rootVariant = {
  default: "border-line bg-card border",
  subtle: "bg-subtle",
};

const itemVariant = {
  default: "hover:bg-subtle data-[state=on]:bg-inverse data-[state=on]:text-on-inverse",
  subtle:
    "data-[state=on]:bg-card data-[state=on]:text-ink data-[state=on]:shadow-subtle data-[state=on]:font-bold",
};

/**
 * Row of joined buttons where exactly one is picked
 * (answer length, formatting, tone preset, source visibility).
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onValueChange,
  variant = "default",
  className,
}: SegmentedProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      aria-label={label}
      // Radix clears the value when the picked item is clicked again. Keep the old one.
      onValueChange={(next) => next && onValueChange(next as T)}
      className={cn(
        "rounded-input inline-flex h-10 items-center gap-1 p-1",
        rootVariant[variant],
        className,
      )}
    >
      {options.map(({ value: optionValue, label, icon: Icon }) => (
        <ToggleGroup.Item
          key={optionValue}
          value={optionValue}
          className={cn(
            "rounded-small text-p4 text-ink-secondary h-full transition-colors outline-none",
            Icon ? "flex aspect-square items-center justify-center" : "px-3",
            "hover:text-ink",
            "focus-visible:border-line-strong",
            itemVariant[variant],
          )}
        >
          {Icon ? (
            <>
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">{label}</span>
            </>
          ) : (
            label
          )}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
