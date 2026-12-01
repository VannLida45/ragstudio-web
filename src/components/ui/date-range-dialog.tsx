"use client";

import { useState } from "react";
import { ArrowRight, Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// All days are "YYYY-MM-DD" text, so time zones never change a date.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function dayString(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "2026-10-01" → "01 Oct 2026". */
function formatDay(day: string) {
  const [year, month, date] = day.split("-");
  return `${date} ${MONTHS[Number(month) - 1].slice(0, 3)} ${year}`;
}

/** Number of days from `from` to `to`, counting both. */
function countDays(from: string, to: string) {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** One month as 6 rows of 7 cells. A cell is a day number, or null for an empty slot. */
function monthCells(year: number, month: number) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: dayCount }, (_, i) => i + 1),
  ];
  while (cells.length < 42) cells.push(null);
  return cells;
}

type DateRangeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Start and end of the range now. Empty text = not picked yet. */
  from: string;
  to: string;
  /** Last day that can be picked. Later days are greyed out. */
  maxDate: string;
  /** What the range filters, used in the texts: "audit log" → "filter the audit log". */
  subject: string;
  onApply: (range: { from: string; to: string }) => void;
};

/** Pop-up with two calendars to pick a start and an end date. */
export function DateRangeDialog({ open, onOpenChange, ...form }: DateRangeDialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="bg-card rounded-card shadow-modal fixed inset-4 z-50 m-auto h-fit max-h-full max-w-2xl overflow-y-auto p-8 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          {/* Mounted only while open, so it starts fresh from the current range each time. */}
          <DateRangeForm {...form} onClose={() => onOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

type Picking = "start" | "end";

function DateField({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <div className="min-w-0 flex-1">
      <span className="text-p3 text-ink-secondary">{label}</span>
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "rounded-input text-p1 mt-2 flex h-14 w-full items-center gap-3 border px-4 text-left transition-colors",
          active ? "border-line-strong ring-line-strong ring-1" : "border-line hover:border-line-strong",
        )}
      >
        <CalendarIcon className="text-ink size-5 shrink-0" aria-hidden />
        {value ? (
          <span className="text-ink">{formatDay(value)}</span>
        ) : (
          <span className="text-ink-muted">Select date</span>
        )}
      </button>
    </div>
  );
}


function DateRangeForm({
  from: initialFrom,
  to: initialTo,
  maxDate,
  subject,
  onApply,
  onClose,
}: Omit<DateRangeDialogProps, "open" | "onOpenChange"> & { onClose: () => void }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [picking, setPicking] = useState<Picking>(
    initialFrom && !initialTo ? "end" : "start",
  );

  // The month shown on the right. The left calendar is the month before it. Counted as year * 12 + month.
  const monthIndex = (day: string) => {
    const [year, month] = day.split("-").map(Number);
    return year * 12 + month - 1;
  };
  const maxIndex = monthIndex(maxDate);
  const [rightIndex, setRightIndex] = useState(() =>
    Math.min(monthIndex(initialTo || initialFrom || maxDate), maxIndex),
  );

  function pick(day: string) {
    if (picking === "start") {
      setFrom(day);
      if (to && to < day) setTo("");
      setPicking("end");
    } else if (!from || day < from) {
      // No start yet, or the day is before the start: begin again.
      setFrom(day);
      setTo("");
    } else {
      setTo(day);
      // The range is complete, so the next click picks a new start.
      setPicking("start");
    }
  }

  const complete = Boolean(from && to);
  const hint = !from
    ? "Pick a start date"
    : !to
      ? "Now pick an end date"
      : `Range ready · Click Apply to filter the ${subject}, or pick a new ${picking} date`;

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <DialogPrimitive.Title className="text-h5 text-ink">
            Custom date range
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="text-p1 text-ink-secondary mt-1">
            Pick a start and end date to filter the {subject}.
          </DialogPrimitive.Description>
        </div>
        <DialogPrimitive.Close
          aria-label="Close"
          className="text-ink-secondary hover:text-ink rounded-xs p-1 transition-colors"
        >
          <X className="size-6" aria-hidden />
        </DialogPrimitive.Close>
      </div>

      <div className="mt-6 flex items-end gap-4">
        <DateField
          label="Start date"
          value={from}
          active={picking === "start"}
          onClick={() => setPicking("start")}
        />
        <ArrowRight className="text-ink-secondary mb-4 size-5 shrink-0" aria-hidden />
        <DateField
          label="End date"
          value={to}
          active={picking === "end"}
          onClick={() => {
            setPicking("end");
            setTo("");
          }}
        />
      </div>

      <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">
        {[rightIndex - 1, rightIndex].map((index, side) => (
          <MonthCalendar
            key={index}
            year={Math.floor(index / 12)}
            month={index % 12}
            from={from}
            to={to}
            maxDate={maxDate}
            onPick={pick}
            // Arrows sit at the outer corners: previous on the left calendar, next on the right.
            previous={side === 0 ? () => setRightIndex((i) => i - 1) : undefined}
            next={
              side === 1 && rightIndex < maxIndex
                ? () => setRightIndex((i) => i + 1)
                : undefined
            }
            nextDisabled={side === 1 && rightIndex >= maxIndex}
          />
        ))}
      </div>

      <p className="text-p3 text-ink-secondary mt-6" aria-live="polite">
        {hint}
      </p>

      <div className="border-line mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
        <div>
          <p className="text-s1 text-ink">
            {complete
              ? `${formatDay(from)} – ${formatDay(to)}`
              : from
                ? formatDay(from)
                : "No range selected"}
          </p>
          <p className="text-p3 text-ink-secondary">
            {complete
              ? `${countDays(from, to)} ${countDays(from, to) === 1 ? "day" : "days"} selected`
              : from
                ? "Pick an end date"
                : "Pick a start date"}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-pill text-btn-md h-11 px-8"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!complete}
            onClick={() => {
              onApply({ from, to });
              onClose();
            }}
            className="rounded-pill text-btn-md h-11 px-8"
          >
            Apply range
          </Button>
        </div>
      </div>
    </>
  );
}

type CalendarProps = {
  year: number;
  month: number; // 0 = January
  from: string;
  to: string;
  maxDate: string;
  onPick: (day: string) => void;
  previous?: () => void;
  next?: () => void;
  nextDisabled?: boolean;
};

/** One month. The picked days are black circles with a grey band between them. */
function MonthCalendar({
  year,
  month,
  from,
  to,
  maxDate,
  onPick,
  previous,
  next,
  nextDisabled,
}: CalendarProps) {
  const arrowClass =
    "border-line text-ink hover:bg-subtle rounded-small flex size-9 shrink-0 items-center justify-center border transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        {previous ? (
          <button type="button" onClick={previous} aria-label="Previous month" className={arrowClass}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>
        ) : (
          <span className="size-9 shrink-0" />
        )}
        <h3 className="text-s2 text-ink">
          {MONTHS[month]} {year}
        </h3>
        {next || nextDisabled ? (
          <button
            type="button"
            onClick={next}
            disabled={nextDisabled}
            aria-label="Next month"
            className={arrowClass}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : (
          <span className="size-9 shrink-0" />
        )}
      </div>

      <div className="text-p3 text-ink-secondary mt-4 grid grid-cols-7 text-center">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="py-2">
            {weekday}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {monthCells(year, month).map((date, i) => {
          if (date === null) return <span key={i} className="h-11" />;

          const day = dayString(year, month, date);
          const isStart = day === from;
          const isEnd = day === to;
          const selected = isStart || isEnd;
          const disabled = day > maxDate;
          // A band behind the days of the range. The first and last day get half a band.
          const band =
            from && to && from !== to && day >= from && day <= to
              ? isStart
                ? "bg-linear-to-r from-transparent from-50% to-subtle to-50%"
                : isEnd
                  ? "bg-linear-to-l from-transparent from-50% to-subtle to-50%"
                  : "bg-subtle"
              : "";

          return (
            <span key={i} className={cn("flex h-11 items-center justify-center", band)}>
              <button
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                aria-label={`${date} ${MONTHS[month]} ${year}`}
                onClick={() => onPick(day)}
                className={cn(
                  "rounded-pill text-p1 size-10 transition-colors",
                  selected
                    ? "bg-inverse text-on-inverse"
                    : "text-ink hover:bg-muted",
                  day === maxDate && !selected && "border-ink border",
                  disabled && "text-ink-disabled pointer-events-none",
                )}
              >
                {date}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
