"use client";

import { intlLocale } from "@/i18n/locales";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { TablePagination } from "@/components/ui/table-pagination";
import { CHATBOT_PAGE_SIZE } from "@/constants/chatbot";
import { useLocale, useTranslations } from "@/i18n/client";
import type {
  ChatbotSort,
  ChatbotStatusFilter,
  ChatbotView,
} from "@/types/chatbot";
import type { ChatbotSummary } from "../types";
import {
  CHATBOT_QUERY_DEFAULTS,
  countByStatus,
  countChatbots,
  selectChatbots,
} from "../query";
import { ChatbotCardGrid } from "./chatbot-card-grid";
import { ChatbotStats } from "./chatbot-stats";
import { ChatbotTable } from "./chatbot-table";
import { ChatbotToolbar } from "./chatbot-toolbar";

type ChatbotListProps = {
  /** Every chatbot the user owns. Paging and filtering happen in the browser. */
  chatbots: ChatbotSummary[];
};

/** The chatbot list screen: stats, toolbar, list or card view, pagination. */
export function ChatbotList({ chatbots }: ChatbotListProps) {
  const t = useTranslations("chatbots");
  const tPages = useTranslations("common.pagination");
  const locale = useLocale();
  const [view, setView] = useState<ChatbotView>("list");
  const [search, setSearch] = useState(CHATBOT_QUERY_DEFAULTS.search);
  const [status, setStatus] = useState<ChatbotStatusFilter>(
    CHATBOT_QUERY_DEFAULTS.status,
  );
  const [sort, setSort] = useState<ChatbotSort>(CHATBOT_QUERY_DEFAULTS.sort);
  const [page, setPage] = useState(CHATBOT_QUERY_DEFAULTS.page);

  const stats = useMemo(() => countChatbots(chatbots), [chatbots]);
  const statusCounts = useMemo(() => countByStatus(chatbots), [chatbots]);
  const result = useMemo(
    () => selectChatbots(chatbots, { search, status, sort, page }),
    [chatbots, search, status, sort, page],
  );

  // Back to the defaults, as the "Clear filters" link does.
  function clearFilters() {
    setSearch(CHATBOT_QUERY_DEFAULTS.search);
    setStatus(CHATBOT_QUERY_DEFAULTS.status);
    setSort(CHATBOT_QUERY_DEFAULTS.sort);
    setPage(1);
  }

  // Changing the search, the filter or the order starts again at page 1.
  function change<T>(setValue: (value: T) => void) {
    return (value: T) => {
      setValue(value);
      setPage(1);
    };
  }

  if (chatbots.length === 0) {
    return <ChatbotListEmpty />;
  }

  const emptyText = t("list.noResults");
  // Rows on this page, for "Showing x of y chatbots".
  const shown = Math.max(
    0,
    Math.min(
      CHATBOT_PAGE_SIZE,
      result.total - (result.page - 1) * CHATBOT_PAGE_SIZE,
    ),
  );

  return (
    <div>
      <PageHeader
        title={t("page.title")}
        description={t("page.description")}
      />

      <div className="mt-8 space-y-6">
        <ChatbotStats stats={stats} />

        <Card>
          <CardHeader>
            <CardTitle>{t("list.allTitle")}</CardTitle>
            <CardDescription>{t("list.allDescription")}</CardDescription>
          </CardHeader>

          <CardContent className="mt-5">
            <ChatbotToolbar
              statusCounts={statusCounts}
              search={search}
          status={status}
          sort={sort}
          view={view}
          onSearchChange={change(setSearch)}
          onStatusChange={change(setStatus)}
          onSortChange={change(setSort)}
              onViewChange={setView}
              onClearFilters={clearFilters}
            />

            <div className="mt-6">
            {view === "list" ? (
              <ChatbotTable rows={result.rows} emptyText={emptyText} />
            ) : (
              <ChatbotCardGrid rows={result.rows} emptyText={emptyText} />
            )}
            </div>
          </CardContent>

          {result.total > 0 && (
            <CardFooter className="mt-6">
              <TablePagination
                page={result.page}
                pageSize={CHATBOT_PAGE_SIZE}
                total={result.total}
                itemLabel={t("list.itemLabel")}
                labels={{
                  summary: t("list.showing", {
                    shown: shown.toLocaleString(intlLocale(locale)),
                    total: result.total.toLocaleString(intlLocale(locale)),
                  }),
                  previous: tPages("prev"),
                  previousAria: tPages("previousPage"),
                  next: tPages("next"),
                  nextAria: tPages("nextPage"),
                  page: (item) => tPages("page", { page: item }),
                }}
                onPageChange={setPage}
                className="w-full"
              />
            </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}

/** Shown to a user who has not created a chatbot yet. */
function ChatbotListEmpty() {
  const t = useTranslations("chatbots.list");

  return (
    <div className="max-w-content mx-auto w-full">
      <div className="rounded-card border-line-dashed bg-card flex flex-col items-center border border-dashed px-6 py-20 text-center">
        <span className="bg-accent-tint rounded-card-sm flex size-16 items-center justify-center">
          <Bot className="text-accent size-8" aria-hidden />
        </span>
        <h1 className="text-h3 text-ink mt-6">{t("emptyTitle")}</h1>
        <p className="text-p3 text-ink-secondary mt-2 max-w-md">
          {t("emptyText")}
        </p>
        <Button
          asChild
          className="rounded-input bg-inverse text-on-inverse text-btn-md mt-8 h-12 px-6 transition-opacity hover:opacity-90"
        >
          <Link href="/chatbots/new">{t("createFirst")}</Link>
        </Button>
      </div>
    </div>
  );
}
