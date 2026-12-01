"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type FilterMenuOption = {
  value: string;
  label: string;
  /** Optional. Shows before the label. */
  icon?: React.ReactNode;
};

type AuditLogFilterMenuProps = {
  /** Read by screen readers. Not shown on screen. */
  label: string;
  /** Muted text before the chosen value, e.g. "Status:". */
  valuePrefix?: string;
  options: FilterMenuOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

// Same look as the status and sort menus on the chatbots page.
const triggerClass =
  "rounded-input border-line bg-card text-p3 text-ink h-12 group hover:border-line-strong data-[state=open]:border-line-strong flex items-center gap-2 border px-4 transition-colors";

const itemClass =
  "rounded-small text-p3 text-ink-body focus:bg-subtle focus:text-ink flex items-center gap-3 px-3 py-2.5";

/** Filter dropdown for the audit log list. */
export function AuditLogFilterMenu({
  label,
  valuePrefix,
  options,
  value,
  onChange,
  className,
}: AuditLogFilterMenuProps) {
  const current = options.find((option) => option.value === value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(triggerClass, "shrink-0", className)}
        >
          {valuePrefix && <span className="text-ink-secondary">{valuePrefix}</span>}
          {current?.icon}
          <span className="truncate font-bold">{current?.label}</span>
          <ChevronDown
            className="text-ink-muted ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="rounded-small border-line bg-card shadow-elevated w-(--radix-dropdown-menu-trigger-width) p-1.5"
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => onChange(option.value)}
            className={cn(
              itemClass,
              option.value === value && "bg-subtle text-ink",
            )}
          >
            {option.icon}
            <span className="flex-1">{option.label}</span>
            {option.value === value && (
              <Check className="text-ink size-4" aria-hidden />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
