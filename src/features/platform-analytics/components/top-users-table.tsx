"use client";

import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { TablePagination } from "@/components/ui/table-pagination";
import { formatNumber } from "@/features/analytics/format";
import { formatCompact } from "../chart-theme";
import type { UserTokenUsage } from "../types";

const PAGE_SIZE = 5;

// Avatar colors, picked by rank so neighbours differ.
const avatarTones = [
  "bg-accent-tint text-accent",
  "bg-warning-tint text-warning-text",
  "bg-info-tint text-info-text",
  "bg-success-tint text-success-text",
  "bg-danger-tint text-danger-text",
];

type RankedUser = UserTokenUsage & { rank: number };

/** "Min-jun Park" → "MP". */
function initials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const columns: DataTableColumn<RankedUser>[] = [
  {
    key: "rank",
    header: "#",
    cell: (row) => (
      <span className="text-ink font-mono">
        {String(row.rank).padStart(2, "0")}
      </span>
    ),
  },
  {
    key: "user",
    header: "User",
    className: "w-full",
    cell: (row) => (
      <span className="flex items-center gap-3">
        <Avatar size="lg">
          <AvatarFallback
            className={`text-c2 font-bold ${avatarTones[(row.rank - 1) % avatarTones.length]}`}
          >
            {row.name ? initials(row.name) : "?"}
          </AvatarFallback>
        </Avatar>
        <span className="flex flex-col">
          <span className="text-p4 text-ink font-bold">{row.name ?? "—"}</span>
          <span className="text-c1 text-ink-secondary">{row.email ?? "—"}</span>
        </span>
      </span>
    ),
  },
  { key: "chatbots", header: "Chatbots", cell: (row) => row.chatbots ?? "—" },
  { key: "messages", header: "Messages", cell: (row) => formatNumber(row.messages) },
  { key: "input", header: "Input", cell: (row) => formatCompact(row.inputTokens) },
  { key: "output", header: "Output", cell: (row) => formatCompact(row.outputTokens) },
  {
    key: "total",
    header: "Total",
    cell: (row) => (
      <span className="text-ink font-bold">
        {formatCompact(row.tokens)}
      </span>
    ),
  },
];

/** All users ranked by total tokens, 5 per page. */
export function TopUsersTable({ users }: { users: UserTokenUsage[] }) {
  const [page, setPage] = useState(1);

  const start = (page - 1) * PAGE_SIZE;
  const pageRows = users
    .slice(start, start + PAGE_SIZE)
    .map((user, i) => ({ ...user, rank: start + i + 1 }));

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-s1 text-ink">Top users by token usage</h3>
          <p className="text-p3 text-ink-secondary">
            Ranked by total tokens · last 30 days
          </p>
        </div>
        <span className="border-line rounded-pill text-c2 text-ink border px-3 py-1.5">
          {formatNumber(users.length)} users
        </span>
      </div>

      <DataTable
        className="mt-6"
        caption="Top users by token usage"
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        emptyText="No token usage yet."
      />

      <TablePagination
        className="mt-6 px-4"
        page={page}
        pageSize={PAGE_SIZE}
        total={users.length}
        itemLabel="users"
        onPageChange={setPage}
      />
    </section>
  );
}
