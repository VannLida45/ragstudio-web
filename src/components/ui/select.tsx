"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
  /** Short note on the right, e.g. why the option cannot be picked. */
  hint?: string;
  /** Shown before the label, e.g. an avatar. */
  icon?: React.ReactNode;
};

type SelectProps = {
  /** Read by screen readers. Not shown on screen. */
  label: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** Shown when nothing is chosen yet. */
  placeholder?: string;
  /** Muted text before the chosen value, e.g. "Chatbot:". */
  valuePrefix?: string;
  className?: string;
  /** A small pill, for a toolbar such as the bar under a question box. */
  compact?: boolean;
  /** Shown before the value inside the button, e.g. an avatar. */
  leading?: React.ReactNode;
  /** "top" opens the list above the button (near the bottom of the page). */
  placement?: "bottom" | "top";
};

/**
 * Dropdown with a styled list (a native <select> list cannot be styled).
 * Keyboard: Arrow keys, Home/End, Enter/Space to choose, Escape to close.
 */
export function Select({
  label,
  options,
  value,
  onChange,
  placeholder = "Select…",
  valuePrefix,
  className = "",
  compact = false,
  leading,
  placement = "bottom",
}: SelectProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const buttonId = `${id}-button`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  // Close when the user clicks outside.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Move focus into the list when it opens.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  // Keep the highlighted option visible in long lists.
  useEffect(() => {
    if (open) {
      document
        .getElementById(`${id}-option-${activeIndex}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex, id]);

  function openList() {
    setActiveIndex(Math.max(0, selectedIndex));
    setOpen(true);
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
  }

  /** Next option that can be picked, so disabled ones are skipped. */
  function step(from: number, direction: 1 | -1) {
    let next = from;
    for (let n = 0; n < options.length; n++) {
      next = next + direction;
      if (next < 0 || next > options.length - 1) return from;
      if (!options[next].disabled) return next;
    }
    return from;
  }

  function onButtonKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  }

  function onListKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => step(i, 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => step(i, -1));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(options[0]?.disabled ? step(0, 1) : 0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(options[last]?.disabled ? step(last, -1) : last);
        break;
      case "Enter":

      case " ":
        e.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span id={labelId} className="sr-only">
        {label}
      </span>

      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${buttonId}`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKeyDown}
        className={`flex items-center gap-2 border text-left transition-colors ${
          compact
            ? `text-p4 text-ink rounded-pill h-8 max-w-64 py-1 ps-1 pe-2.5 font-medium ${
                open
                  ? "bg-muted border-accent"
                  : "bg-subtle hover:bg-muted border-transparent"
              }`
            : `bg-card text-p1 rounded-small shadow-subtle h-12 w-full px-4 ${
                // Open and hover both use the purple accent, never the black line token.
                open ? "border-accent" : "border-line hover:border-accent"
              }`
        }`}
      >
        {leading}
        <span className="min-w-0 flex-1 truncate">
          {valuePrefix && (
            <span className="text-ink-secondary">{valuePrefix} </span>
          )}
          <span className={selected ? "text-ink" : "text-ink-muted"}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={compact ? "text-ink-muted size-4 shrink-0" : undefined}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-activedescendant={optionId(activeIndex)}
          onKeyDown={onListKeyDown}
          className={`motion-pop-in bg-card border-line shadow-elevated rounded-small absolute left-0 z-20 max-h-72 overflow-y-auto border p-1.5 ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          } ${compact ? "w-72" : "w-full"}`}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled}
                onClick={() => choose(index)}
                onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                className={`rounded-tag text-p3 flex items-center gap-2 px-3 py-2.5 ${
                  option.disabled
                    ? "text-ink-disabled cursor-not-allowed"
                    : `cursor-pointer ${index === activeIndex ? "bg-subtle" : ""} ${
                        isSelected ? "text-ink font-medium" : "text-ink-body"
                      }`
                }`}
              >
                {option.icon}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.hint && (
                  <span className="text-c1 shrink-0">{option.hint}</span>
                )}
                {isSelected && !option.disabled && (
                  <Check className="text-accent size-4 shrink-0" aria-hidden />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
