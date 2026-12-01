"use client";

import Link from "next/link";
import {
  Check,
  ChevronDown,
  CircleArrowDown,
  CircleArrowUp,
  Clock,
  LayoutGrid,
  List,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { PillTone } from "@/components/ui/status-pill";
import {
  CHATBOT_SORTS,
  CHATBOT_STATUS_FILTERS,
  CHATBOT_STATUS_TONE,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import { CHATBOT_QUERY_DEFAULTS } from "../query";
import { cn } from "@/lib/utils";
import type {
  ChatbotSort,
  ChatbotStatusFilter,
  ChatbotView,
} from "@/types/chatbot";

type ChatbotToolbarProps = {
  /** How many chatbots each status would show, for the counts in the menu. */
  statusCounts: Record<ChatbotStatusFilter, number>;
  search: string;
  status: ChatbotStatusFilter;
  sort: ChatbotSort;
  view: ChatbotView;
  onSearchChange: (search: string) => void;
  onStatusChange: (status: ChatbotStatusFilter) => void;
  onSortChange: (sort: ChatbotSort) => void;
  onViewChange: (view: ChatbotView) => void;
  /** Puts the search, the status filter and the order back to their defaults. */
  onClearFilters: () => void;
};

const fieldClass =
  "rounded-input border-line bg-card text-p3 text-ink h-12 transition-colors";

/** Search, status filter, sort, list/card toggle and the Create chatbot button. */
export function ChatbotToolbar({
  statusCounts,
  search,
  status,
  sort,
  view,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onViewChange,
  onClearFilters,
}: ChatbotToolbarProps) {
  const t = useTranslations("chatbots");
  const filtered =
    search !== CHATBOT_QUERY_DEFAULTS.search ||
    status !== CHATBOT_QUERY_DEFAULTS.status ||
    sort !== CHATBOT_QUERY_DEFAULTS.sort;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full min-w-56 sm:w-auto sm:flex-1 sm:max-w-80">
        <label className="sr-only" htmlFor="chatbot-search">
          {t("toolbar.search")}
        </label>
        <Search
          className="text-ink-muted pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
          aria-hidden
        />
        <Input
          id="chatbot-search"
          type="search"
          value={search}
          placeholder={t("toolbar.search")}
          onChange={(event) => onSearchChange(event.target.value)}
          className={cn(fieldClass, "pl-11")}
        />
      </div>

      <StatusMenu
        selected={status}
        counts={statusCounts}
        onSelect={onStatusChange}
      />

      <SortMenu selected={sort} onSelect={onSortChange} />

      {filtered && (
        <Button variant="link" className="text-accent px-1" onClick={onClearFilters}>
          {t("toolbar.clearFilters")}
        </Button>
      )}

      <div className="ml-auto flex items-center gap-3">
        <Segmented
          label={t("toolbar.viewLabel")}
          value={view}
          onValueChange={onViewChange}
          options={[
            { value: "list", label: t("toolbar.listView"), icon: List },
            { value: "card", label: t("toolbar.cardView"), icon: LayoutGrid },
          ]}
          className="h-12"
        />

        <Button
          asChild
          className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-5 transition-opacity hover:opacity-90"
        >
          <Link href="/chatbots/new">
            <Plus aria-hidden />
            {t("actions.create")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

const toneDot: Record<PillTone, string> = {
  success: "bg-success-text",
  warning: "bg-warning-text",
  alert: "bg-alert-text",
  danger: "bg-danger-text",
  info: "bg-info-text",
  neutral: "bg-neutral-text",
};

/** Dot colour for the status menu. Uses the same tone as the status pill. */
function statusDot(status: ChatbotStatusFilter) {
  return status === "ALL"
    ? "border-ink-muted border-2"
    : toneDot[CHATBOT_STATUS_TONE[status]];
}

const triggerClass =
  "rounded-input border-line bg-card text-p3 text-ink h-12 group hover:border-line-strong data-[state=open]:border-line-strong flex items-center gap-2 border px-4 transition-colors";

const itemClass =
  "rounded-tag text-p3 text-ink-body focus:bg-subtle focus:text-ink flex items-center gap-2.5 px-2.5 py-2";

/** Status filter: a colour dot and how many chatbots each status has. */
function StatusMenu({
  selected,
  counts,
  onSelect,
}: {
  selected: ChatbotStatusFilter;
  counts: Record<ChatbotStatusFilter, number>;
  onSelect: (status: ChatbotStatusFilter) => void;
}) {
  const t = useTranslations("chatbots");
  // "All statuses" in the open menu, "All" on the closed one.
  const label = (status: ChatbotStatusFilter, short = false) =>
    status === "ALL"
      ? t(short ? "toolbar.allShort" : "toolbar.allStatuses")
      : t(`statusLabel.${status}`);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("toolbar.filterByStatus")}
          className={cn(triggerClass, "w-full shrink-0 sm:w-48")}
        >
          <span className="text-ink-secondary">{t("toolbar.statusPrefix")}</span>
          <span
            className={cn("rounded-pill size-2.5 shrink-0", statusDot(selected))}
            aria-hidden
          />
          <span className="truncate font-bold">{label(selected, true)}</span>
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
        {CHATBOT_STATUS_FILTERS.map((value) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => onSelect(value)}
            className={cn(itemClass, value === selected && "bg-subtle text-ink")}
          >
            <span
              className={cn("rounded-pill size-2 shrink-0", statusDot(value))}
              aria-hidden
            />
            <span className="flex-1">{label(value)}</span>
            <span className="text-ink-secondary tabular">{counts[value]}</span>
            {value === selected && (
              <Check className="text-ink size-3.5" aria-hidden />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Icon shown next to each order. */
const sortIcon: Record<ChatbotSort, LucideIcon> = {
  CREATED_DESC: Clock,
  CREATED_ASC: Clock,
  NAME_ASC: CircleArrowDown,
  NAME_DESC: CircleArrowUp,
  MESSAGES_DESC: MessageSquare,
  MESSAGES_ASC: MessageSquare,
};

/** Order menu: one icon per order. */
function SortMenu({
  selected,
  onSelect,
}: {
  selected: ChatbotSort;
  onSelect: (sort: ChatbotSort) => void;
}) {
  const t = useTranslations("chatbots.toolbar");
  const CurrentIcon = sortIcon[selected];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("sortLabel")}
          className={cn(triggerClass, "w-full shrink-0 sm:w-56")}
        >
          <span className="text-ink-secondary">{t("sortPrefix")}</span>
          <CurrentIcon className="text-ink-secondary size-4 shrink-0" aria-hidden />
          <span className="truncate font-bold">{t(`sort.${selected}`)}</span>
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
        {CHATBOT_SORTS.map((value) => {
          const Icon = sortIcon[value];
          return (
            <DropdownMenuItem
              key={value}
              onSelect={() => onSelect(value)}
              className={cn(itemClass, value === selected && "bg-subtle text-ink")}
            >
              <Icon className="text-ink-secondary size-4 shrink-0" aria-hidden />
              <span className="flex-1">{t(`sort.${value}`)}</span>
              {value === selected && (
                <Check className="text-ink size-3.5" aria-hidden />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
