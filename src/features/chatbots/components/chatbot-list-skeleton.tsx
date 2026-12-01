"use client";

import {
  ChevronDown,
  CircleAlert,
  CircleArrowDown,
  CircleCheck,
  Cpu,
  LayoutGrid,
  List,
  Plus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { CHATBOT_SORTS } from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import type { Translator } from "@/i18n/translator";
import { cn } from "@/lib/utils";

// Loading screen for the chatbot list. Same layout as ChatbotList: the fixed
// text and the controls show right away, and the numbers and rows are grey
// blocks. The controls look real but are `inert` until the page is ready.
// A client file only to read the texts in the user's language.

const ROWS = [0, 1, 2, 3, 4];

/** Same classes as ChatbotToolbar. */
const fieldClass =
  "rounded-input border-line bg-card text-p3 text-ink h-12 transition-colors";
const triggerClass =
  "rounded-input border-line bg-card text-p3 text-ink h-12 flex items-center gap-2 border px-4";

/** The toolbar opens with "All" statuses and the first order. */
const DEFAULT_SORT = CHATBOT_SORTS[0];

/** Same four cards as ChatbotStats. A null hint is counted from the data. */
const STATS = [
  { title: "total", hint: "totalHint", icon: Cpu, card: "bg-accent-tint", tone: "text-accent" },
  { title: "active", hint: null, icon: CircleCheck, card: "bg-success-tint", tone: "text-success-text" },
  { title: "notLive", hint: "notLiveHint", icon: CircleAlert, card: "bg-warning-tint", tone: "text-warning-text" },
  { title: "disabled", hint: "disabledHint", icon: TriangleAlert, card: "bg-danger-tint", tone: "text-danger-text" },
] as const;

/** Same columns as ChatbotTable, with a grey block in every cell. */
const columns = (
  t: Translator<"chatbots.table">,
): DataTableColumn<number>[] => [
  {
    key: "name",
    header: t("chatbot"),
    cell: () => (
      <div className="flex flex-col gap-1.5 py-0.5">
        <SkeletonBlock className="h-4 w-40 max-w-full" />
        <SkeletonBlock className="h-3 w-56 max-w-full" />
      </div>
    ),
  },
  {
    key: "status",
    header: t("status"),
    className: "w-28",
    cell: () => <SkeletonBlock className="rounded-pill h-7 w-20" />,
  },
  {
    key: "knowledge",
    header: t("knowledgeBase"),
    className: "w-44",
    cell: () => <SkeletonBlock className="h-4 w-28" />,
  },
  {
    key: "messages",
    header: t("messages"),
    className: "w-28 text-right",
    cell: () => <SkeletonBlock className="ml-auto h-4 w-12" />,
  },
  {
    key: "created",
    header: t("created"),
    className: "w-32",
    cell: () => <SkeletonBlock className="h-4 w-20" />,
  },
  {
    key: "updated",
    header: t("updated"),
    className: "w-36",
    cell: () => <SkeletonBlock className="h-4 w-20" />,
  },
];

export function ChatbotListSkeleton() {
  const t = useTranslations("chatbots");
  const tStats = useTranslations("chatbots.stats");
  const tTable = useTranslations("chatbots.table");

  return (
    <div role="status" aria-label={t("loading.list")} aria-busy="true">
      <PageHeader
        title={t("page.title")}
        description={t("page.description")}
      />

      <div className="mt-8 space-y-6">
        <dl className="@xl:grid-cols-2 @5xl:grid-cols-4 grid grid-cols-1 gap-4">
          {STATS.map(({ title, hint, icon: Icon, card, tone }) => (
            <Card
              key={title}
              className={cn("rounded-card-sm border-0 p-6 shadow-none", card)}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn("size-6 shrink-0", tone)} aria-hidden />
                <dt className="text-p2 text-ink">{tStats(title)}</dt>
              </div>
              {/* The real number and hint, invisible, with the grey bar on
                  top: the card is exactly as tall as the loaded one. */}
              <dd className="text-h2 tabular relative mt-5">
                <span className="invisible">0</span>
                <SkeletonBlock className="rounded-small absolute inset-y-1 left-0 w-16" />
              </dd>
              {hint ? (
                <p className="text-c1 text-ink-secondary mt-1">{tStats(hint)}</p>
              ) : (
                <p className="text-c1 relative mt-1">
                  <span className="invisible">0%</span>
                  <SkeletonBlock className="absolute inset-y-0.5 left-0 w-24" />
                </p>
              )}
            </Card>
          ))}
        </dl>

        <Card>
          <CardHeader>
            <CardTitle>{t("list.allTitle")}</CardTitle>
            <CardDescription>{t("list.allDescription")}</CardDescription>
          </CardHeader>

          <CardContent className="mt-5">
            {/* Same as ChatbotToolbar with its defaults: search, status, sort, view, create */}
            <div inert className="flex flex-wrap items-center gap-3">
              <div className="relative w-full min-w-56 sm:w-auto sm:max-w-80 sm:flex-1">
                <label className="sr-only" htmlFor="chatbot-search-loading">
                  {t("toolbar.search")}
                </label>
                <Search
                  className="text-ink-muted pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
                  aria-hidden
                />
                <Input
                  id="chatbot-search-loading"
                  type="search"
                  placeholder={t("toolbar.search")}
                  className={cn(fieldClass, "pl-11")}
                />
              </div>

              <button type="button" className={cn(triggerClass, "w-full shrink-0 sm:w-48")}>
                <span className="text-ink-secondary">{t("toolbar.statusPrefix")}</span>
                <span
                  className="rounded-pill border-ink-muted size-2.5 shrink-0 border-2"
                  aria-hidden
                />
                <span className="truncate font-bold">{t("toolbar.allShort")}</span>
                <ChevronDown className="text-ink-muted ml-auto size-4 shrink-0" aria-hidden />
              </button>

              <button type="button" className={cn(triggerClass, "w-full shrink-0 sm:w-56")}>
                <span className="text-ink-secondary">{t("toolbar.sortPrefix")}</span>
                <CircleArrowDown className="text-ink-secondary size-4 shrink-0" aria-hidden />
                <span className="truncate font-bold">
                  {t(`toolbar.sort.${DEFAULT_SORT}`)}
                </span>
                <ChevronDown className="text-ink-muted ml-auto size-4 shrink-0" aria-hidden />
              </button>

              <div className="ml-auto flex items-center gap-3">
                {/* Same look as Segmented, list view picked */}
                <div className="rounded-input border-line bg-card inline-flex h-12 items-center gap-1 border p-1">
                  <span className="rounded-small text-p4 bg-inverse text-on-inverse flex aspect-square h-full items-center justify-center">
                    <List className="size-4" aria-hidden />
                  </span>
                  <span className="rounded-small text-p4 text-ink-secondary flex aspect-square h-full items-center justify-center">
                    <LayoutGrid className="size-4" aria-hidden />
                  </span>
                </div>

                <span className="rounded-input bg-inverse text-on-inverse text-btn-md inline-flex h-12 items-center gap-2 px-5 whitespace-nowrap">
                  <Plus aria-hidden className="size-4" />
                  {t("actions.create")}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <DataTable
                columns={columns(tTable)}
                rows={ROWS}
                rowKey={String}
                className="min-w-4xl table-fixed"
                caption={tTable("caption")}
              />
            </div>
          </CardContent>

          <CardFooter className="mt-6">
            <div className="flex w-full flex-wrap items-center justify-between gap-4">
              {/* "Showing x of y chatbots" is counted from the data */}
              <SkeletonBlock className="h-4 w-40" />
              <PaginationSkeleton />
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

/** Same look as the page buttons of TablePagination on page 1. Not clickable yet. */
function PaginationSkeleton() {
  const t = useTranslations("common.pagination");

  return (
    <Pagination inert>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            disabled
            label={t("prev")}
            aria-label={t("previousPage")}
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink isActive aria-label={t("page", { page: 1 })}>
            1
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext label={t("next")} aria-label={t("nextPage")} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
