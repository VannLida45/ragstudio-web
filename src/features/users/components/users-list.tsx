"use client";

import { CountUp } from "@/components/ui/count-up";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ListFilter,
  Mail,
  UserCheck,
  UserRoundX,
  Users,
  UserX,
} from "lucide-react";
import { GithubOutlineIcon } from "@/components/icons/github-outline-icon";
import { GoogleOutlineIcon } from "@/components/icons/google-outline-icon";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { TablePagination } from "@/components/ui/table-pagination";
import { ADMIN_SIGN_IN_URL, RETURN_TO_PARAM } from "@/constants/auth";
import {
  adminUserAvatarUrl,
  SIGN_UP_LABEL,
  SIGN_UP_METHODS,
  USER_ERROR_COPY,
  USER_ERROR_FALLBACK,
  USER_INACTIVE_DAYS,
  USER_STATUS_LABEL,
  USER_STATUSES,
  USERS_PAGE_SIZE,
  USERS_SCREEN_COPY,
  type SignUpMethod,
  type UserStatus,
} from "@/constants/users";
import { initials } from "@/features/audit-log/format";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import {
  ModerationSelect,
  SelectDot,
} from "@/features/moderation/components/moderation-select";
import { cn } from "@/lib/utils";
import {
  buildUsersQuery,
  DEFAULT_USERS_FILTERS,
  type UsersFilters,
} from "../filters";
import { formatQuota } from "../format";
import { UsersError, useUsers } from "../hooks";
import type {
  ApiAdminUser,
  UsersPageData,
  UsersQuery,
  UsersSummaryCounts,
} from "../types";
import { formatBytes, formatDayInZone, formatLastLogin } from "../units";
import { UserStatusPill } from "./user-status-pill";

const filterIconClass = "size-4 shrink-0";

/** Dot colour for each status filter, in the same style as the chatbot status filter. */
const statusDot: Record<UserStatus, string> = {
  ACTIVE: "bg-success-text",
  UNVERIFIED: "bg-neutral-text",
  SUSPENDED: "bg-danger-text",
  // Red like Suspended, but hollow to tell them apart.
  PENDING_DELETION: "border-danger-text border-2",
};

const signUpIcon: Record<SignUpMethod, React.ReactNode> = {
  EMAIL: <Mail className={filterIconClass} aria-hidden />,
  GOOGLE: <GoogleOutlineIcon className={filterIconClass} />,
  GITHUB: <GithubOutlineIcon className={filterIconClass} />,
};

const allOption = {
  value: DEFAULT_USERS_FILTERS.status,
  label: "All",
  icon: <ListFilter className={filterIconClass} aria-hidden />,
};

const statusOptions = [
  allOption,
  ...USER_STATUSES.map((s) => ({
    value: s,
    label: USER_STATUS_LABEL[s],
    icon: <SelectDot className={statusDot[s]} />,
  })),
];

const signUpOptions = [
  allOption,
  ...SIGN_UP_METHODS.map((m) => ({
    value: m,
    label: SIGN_UP_LABEL[m],
    icon: signUpIcon[m],
  })),
];

// Avatar colors, picked by the user's place in the list.
const avatarTones = [
  "bg-danger-tint text-danger-text",
  "bg-accent-tint text-accent",
  "bg-info-tint text-info-text",
  "bg-warning-tint text-warning-text",
  "bg-success-tint text-success-text",
];

function SummaryCard({
  tone,
  icon,
  title,
  value,
  note,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  /** Null when it could not be loaded. */
  value: number | null;
  note: string;
}) {
  return (
    <section className={cn(tone, "rounded-card-sm border-line border p-5")}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-11 shrink-0 items-center justify-center">
          {icon}
        </span>
        <h2 className="text-p3 text-ink font-bold">{title}</h2>
      </div>
      <p className="text-h2 text-ink tabular mt-5">
        {value === null ? "—" : <CountUp value={value.toLocaleString("en-US")} />}
      </p>
      <p className="text-c1 text-ink-secondary mt-1">{note}</p>
    </section>
  );
}

/** Toggle chip for a yes/no filter. Black when on. */
function FilterChip({
  pressed,
  onToggle,
  children,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={cn(
        "rounded-input text-p4 h-12 border px-4 transition-colors",
        pressed
          ? "bg-inverse text-on-inverse border-transparent font-bold"
          : "border-line bg-card text-ink hover:bg-subtle",
      )}
    >
      {children}
    </button>
  );
}

/** Admin "Users": numbers on top, then the filterable table of every owner account. */
export function UsersList({
  summary,
  initial,
}: {
  summary: UsersSummaryCounts;
  initial: {
    query: UsersQuery;
    data: UsersPageData | null;
    /** Time zone the server rendered with. The browser's is used after hydration. */
    timeZone: string;
  };
}) {
  const timeZone = useViewerTimeZone(initial.timeZone);
  const [now] = useState(() => new Date());
  const [filters, setFilters] = useState(DEFAULT_USERS_FILTERS);
  const [page, setPage] = useState(1);
  const router = useRouter();

  const query = buildUsersQuery(filters, page - 1, now);
  const users = useUsers(query, initial);
  const rows = users.data?.users ?? [];
  const messages = users.data?.messages;

  // Every filter change goes back to page 1, so we never land on a page that no longer exists.
  function setFilter<K extends keyof UsersFilters>(key: K, value: UsersFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  const errorCode =
    users.error instanceof UsersError
      ? users.error.errorCode
      : users.error
        ? "INTERNAL_ERROR"
        : null;
  const signedOut = errorCode === "HTTP_401" || errorCode === "UNAUTHENTICATED";

  const columns: DataTableColumn<ApiAdminUser>[] = [
    {
      key: "user",
      header: "User",
      // Narrow and cut with "…" (the full name and email on hover). With the
      // columns that hide on a narrow table (see the classes below), the
      // table fits its box at every width instead of scrolling sideways.
      cell: (row) => {
        const index = rows.findIndex((user) => user.userId === row.userId);
        const name = row.fullName ?? row.email;
        const photoUrl = adminUserAvatarUrl(row.userId, row.avatarKey);
        return (
          <span className="flex items-center gap-3" title={`${name}
${row.email}`}>
            <Avatar size="lg">
              {photoUrl && <AvatarImage src={photoUrl} alt="" />}
              <AvatarFallback
                className={cn(
                  "text-c2 font-bold",
                  avatarTones[index % avatarTones.length],
                )}
              >
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <span className="flex w-28 min-w-0 flex-col @xl:w-40 @7xl:w-48">
              <span className="text-p4 text-ink truncate font-bold">{name}</span>
              <span className="text-c1 text-ink-secondary truncate">
                {row.email}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "signup",
      header: "Sign-up",
      className: "hidden @4xl:table-cell",
      cell: (row) => SIGN_UP_LABEL[row.signupMethod] ?? row.signupMethod,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <UserStatusPill status={row.status} />,
    },
    {
      key: "bots",
      header: "Bots",
      className: "hidden @5xl:table-cell",
      cell: (row) => row.quota.botCount,
    },
    {
      key: "storage",
      header: "Storage",
      className: "hidden @3xl:table-cell",
      cell: (row) => formatBytes(row.quota.storageUsedBytes),
    },
    {
      key: "messages",
      header: `Msgs / mo`,
      className: "hidden @5xl:table-cell",
      cell: (row) =>
        messages ? (messages[row.userId] ?? 0).toLocaleString("en-US") : "—",
    },
    {
      key: "login",
      header: "Last login",
      className: "hidden @2xl:table-cell",
      cell: (row) => formatLastLogin(row.lastLoginAt, timeZone, now),
    },
    {
      key: "created",
      header: "Created",
      className: "hidden @7xl:table-cell",
      cell: (row) => formatDayInZone(row.createdAt, timeZone),
    },
    {
      key: "quota",
      header: "Quota",
      className: "hidden @4xl:table-cell",
      cell: (row) => formatQuota(row.quota),
    },
    {
      key: "action",
      header: "Action",
      // On a phone the whole row is still clickable.
      className: "hidden @xl:table-cell",
      cell: (row) => (
        <Button
          asChild
          variant="outline"
          className="bg-card rounded-pill text-btn-sm h-10 px-5 hover:bg-black hover:text-white"
        >
          <Link
            href={`/admin/users/${row.userId}`}
            aria-label={`Manage ${row.fullName ?? row.email}`}
            // The row is clickable too, so the click is handled here only once.
            onClick={(event) => event.stopPropagation()}
          >
            Manage
          </Link>
        </Button>
      ),
    },
  ];

  const activeNote =
    summary.active !== null && summary.total
      ? `${Math.round((summary.active / summary.total) * 100)}% of registered`
      : "Of registered";

  return (
    <div>
      <PageHeader
        title="Users"
        description="Manage accounts, status, sessions and sign-in security for every user."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="motion-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            tone="bg-accent-tint"
            icon={<Users className="text-accent size-5" aria-hidden />}
            title="Total users"
            value={summary.total}
            note="Registered accounts"
          />
          <SummaryCard
            tone="bg-success-tint"
            icon={<UserCheck className="text-success-text size-5" aria-hidden />}
            title="Active users"
            value={summary.active}
            note={activeNote}
          />
          <SummaryCard
            tone="bg-warning-tint"
            icon={
              <UserRoundX className="text-warning-text size-5" aria-hidden />
            }
            title="Unverified users"
            value={summary.unverified}
            note="Cannot sign in"
          />
          <SummaryCard
            tone="bg-danger-tint"
            icon={<UserX className="text-danger-text size-5" aria-hidden />}
            title="Suspended users"
            value={summary.suspended}
            note="Chatbots offline"
          />
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">All users</h2>
              <p className="text-p4 text-ink-secondary mt-1">
                Filter and manage user accounts
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ModerationSelect
                label="Status"
                valuePrefix="Status:"
                options={statusOptions}
                value={filters.status}
                onChange={(value) => setFilter("status", value)}
                className="w-60 max-w-full"
              />
              <ModerationSelect
                label="Sign-up"
                valuePrefix="Sign-up:"
                options={signUpOptions}
                value={filters.signUp}
                onChange={(value) => setFilter("signUp", value)}
                className="w-48 max-w-full"
              />
              <FilterChip
                pressed={filters.overQuota}
                onToggle={() => setFilter("overQuota", !filters.overQuota)}
              >
                Over quota
              </FilterChip>
              <FilterChip
                pressed={filters.inactive}
                onToggle={() => setFilter("inactive", !filters.inactive)}
              >
                Inactive {USER_INACTIVE_DAYS}+ days
              </FilterChip>
            </div>
          </div>

          {errorCode ? (
            <div
              role="alert"
              className="border-line rounded-small bg-page mt-6 flex flex-col items-start gap-3 border p-5"
            >
              <p className="text-p4 text-ink font-bold">
                {USERS_SCREEN_COPY.loadTitle}
              </p>
              <p className="text-p3 text-ink-secondary">
                {USER_ERROR_COPY[errorCode] ?? USER_ERROR_FALLBACK}
              </p>
              {signedOut ? (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-pill text-btn-sm h-10 px-5"
                >
                  <a
                    href={`${ADMIN_SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent("/admin/users")}`}
                  >
                    {USERS_SCREEN_COPY.signIn}
                  </a>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-pill text-btn-sm h-10 px-5"
                  onClick={() => users.refetch()}
                >
                  {USERS_SCREEN_COPY.retry}
                </Button>
              )}
            </div>
          ) : (
            <>
              <div
                aria-busy={users.isFetching}
                // The columns show or hide by this box's width (@container),
                // so a collapsed sidebar shows more of them.
                className={cn(
                  "@container transition-opacity",
                  users.isPlaceholderData && "opacity-60",
                )}
              >
                <DataTable
                  className="mt-6"
                  caption="All users"
                  columns={columns.map((column) => ({
                    ...column,
                    className: cn("px-3", column.className),
                  }))}
                  rows={rows}
                  rowKey={(row) => row.userId}
                  onRowClick={(row) => router.push(`/admin/users/${row.userId}`)}
                  emptyText={
                    users.isPending
                      ? USERS_SCREEN_COPY.loading
                      : USERS_SCREEN_COPY.empty
                  }
                />
              </div>

              <TablePagination
                className="mt-6"
                page={page}
                pageSize={USERS_PAGE_SIZE}
                total={users.data?.totalItems ?? 0}
                itemLabel="users"
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
