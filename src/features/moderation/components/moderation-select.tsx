"use client";

import { ListBox, Select } from "@heroui/react";
import type { SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ModerationSelectProps = {
  /** Read by screen readers. Not shown on screen. */
  label: string;
  /** `icon` is optional and shows before the option's label. */
  options: (SelectOption & { icon?: React.ReactNode })[];
  value: string;
  onChange: (value: string) => void;
  /** Muted text before the chosen value, e.g. "Status:". */
  valuePrefix?: string;
  className?: string;
  /** Classes for the dropdown panel. Default is the same width as the trigger. */
  popoverClassName?: string;
};

/**
 * Status dot for an option's `icon`. `className` sets its colour. The box is as
 * wide as a size-4 icon, so the labels line up when icons and dots are mixed.
 */
export function SelectDot({ className }: { className: string }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden>
      <span className={cn("rounded-pill size-2.5", className)} />
    </span>
  );
}

/** HeroUI dropdown for the moderation filters. Same props as our own Select. */
export function ModerationSelect({
  label,
  options,
  value,
  onChange,
  valuePrefix,
  className,
  popoverClassName = "w-(--trigger-width)",
}: ModerationSelectProps) {
  const selected = options.find((option) => option.value === value);

  return (
    <Select
      aria-label={label}
      className={className}
      selectedKey={value}
      onSelectionChange={(key) => key !== null && onChange(String(key))}
    >
      <Select.Trigger className="rounded-input border-line bg-card text-p3 text-ink hover:border-line-strong data-[open=true]:border-line-strong flex h-12 items-center gap-2 border px-4 shadow-none transition-colors">
        <Select.Value
          className={cn(
            "text-p3 flex flex-1 items-center truncate text-left",
            selected?.icon ? "gap-2" : "gap-1",
          )}
        >
          {valuePrefix && (
            <span className="text-ink-secondary">{valuePrefix} </span>
          )}
          {selected?.icon}
          <span className="text-ink font-bold">{selected?.label}</span>
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover
        className={cn(
          "rounded-small border-line bg-card shadow-elevated border p-1.5",
          popoverClassName,
        )}
      >
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.value}
              id={option.value}
              textValue={option.label}
              className="rounded-small text-p3 text-ink-body data-[hovered=true]:bg-subtle data-[focused=true]:bg-subtle data-[selected=true]:bg-subtle data-[selected=true]:text-ink px-3 py-2.5"
            >
              <span className="flex items-center gap-2.5">
                {option.icon}
                {option.label}
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
