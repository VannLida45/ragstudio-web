"use client";

import { ListBox, Select } from "@heroui/react";
import type { SelectOption } from "@/components/ui/select";

type AuditLogSelectProps = {
  /** Read by screen readers. Not shown on screen. */
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Muted text before the chosen value, e.g. "Admin:". */
  valuePrefix?: string;
  className?: string;
};

/** HeroUI dropdown for the audit log filters. Same props as our own Select. */
export function AuditLogSelect({
  label,
  options,
  value,
  onChange,
  valuePrefix,
  className,
}: AuditLogSelectProps) {
  const selected = options.find((option) => option.value === value);

  return (
    <Select
      aria-label={label}
      className={className}
      selectedKey={value}
      onSelectionChange={(key) => key !== null && onChange(String(key))}
    >
      <Select.Trigger className="rounded-small border-line bg-card shadow-subtle h-10 border px-3">
        <Select.Value className="text-p3 truncate">
          {valuePrefix && (
            <span className="text-ink-secondary">{valuePrefix} </span>
          )}
          <span className="text-ink">{selected?.label}</span>
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover className="bg-card border-line shadow-elevated rounded-small border">
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.value}
              id={option.value}
              textValue={option.label}
              className="rounded-tag"
            >
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
