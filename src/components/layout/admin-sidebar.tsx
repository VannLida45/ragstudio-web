"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChartPie,
  ClipboardList,
  Cpu,
  LayoutGrid,
  Lock,
  LogOut,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppSidebar, type SidebarNavItem } from "./app-sidebar";
import { SignOutDialog } from "./sign-out-dialog";

type AdminSidebarTab =
  | "overview"
  | "analytics"
  | "users"
  | "models"
  | "moderation"
  | "appeals"
  | "audit-log"
  | "security";

// MOCK: `mockAdmin` is only used when nobody is signed in (no Auth.js on this
// machine). The layout passes the real admin from the account API.
// `mockCounts` is used only then too; the layout passes the real counts.
const mockAdmin = { name: "Sophea Chan", email: "sophea@ragstudio.io" };
const mockCounts = { openReports: 12, pendingAppeals: 3 };

type AdminSidebarProps = {
  user?: { name: string; email: string };
  /** Chatbots with an open report, shown next to Moderation. */
  openReports?: number;
  /** Pending appeals, shown next to Appeals. */
  pendingAppeals?: number;
};

/** Picks the selected tab from the page address. */
function tabFromPath(pathname: string): AdminSidebarTab | undefined {
  if (pathname === "/admin") return "overview";
  if (pathname.startsWith("/admin/analytics")) return "analytics";
  if (pathname.startsWith("/admin/users")) return "users";
  if (pathname.startsWith("/admin/models")) return "models";
  if (pathname.startsWith("/admin/moderation")) return "moderation";
  if (pathname.startsWith("/admin/appeals")) return "appeals";
  if (
    pathname.startsWith("/admin/audit-log") ||
    pathname.startsWith("/admin/monitoring")
  )
    return "audit-log";
  if (pathname.startsWith("/admin/security")) return "security";
  return undefined;
}

/** Left sidebar for admin pages. Placed once in (admin)/layout.tsx. */
export function AdminSidebar({
  user = mockAdmin,
  openReports = mockCounts.openReports,
  pendingAppeals = mockCounts.pendingAppeals,
}: AdminSidebarProps) {
  const t = useTranslations("layout.nav");
  const tabs: SidebarNavItem[] = [
    { key: "overview", label: t("platformOverview"), href: "/admin", icon: LayoutGrid },
    { key: "analytics", label: t("platformAnalytics"), href: "/admin/analytics", icon: ChartPie },
    { key: "users", label: t("users"), href: "/admin/users", icon: Users },
    { key: "models", label: t("models"), href: "/admin/models", icon: Cpu },
    {
      key: "moderation",
      label: t("moderation"),
      href: "/admin/moderation",
      icon: ShieldCheck,
      badge: openReports || undefined,
    },
    {
      key: "appeals",
      label: t("appeals"),
      href: "/admin/appeals",
      icon: Scale,
      badge: pendingAppeals || undefined,
    },
    {
      key: "audit-log",
      label: t("auditLog"),
      href: "/admin/audit-log",
      icon: ClipboardList,
    },
  ];

  // TODO: the /admin/security page is not built yet.
  const bottomTabs: SidebarNavItem[] = [
    { key: "security", label: t("security"), href: "/admin/security", icon: Lock },
  ];

  return (
    <AppSidebar
      homeHref="/admin"
      groupLabel={t("platform")}
      items={tabs}
      bottomItems={bottomTabs}
      activeKey={tabFromPath(usePathname())}
      footer={<AdminAccountBox user={user} />}
    />
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

/**
 * Signed-in admin at the bottom of the sidebar. Security has its own tab, so
 * the only action is Sign out: a button when open, a popup on the avatar when collapsed.
 */
function AdminAccountBox({ user }: { user: { name: string; email: string } }) {
  const t = useTranslations("layout.account");
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <div
      title={user.name}
      className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center"
    >
      <Avatar className="size-10 group-data-[collapsible=icon]:hidden" aria-hidden>
        <AvatarFallback className="bg-accent-tint text-c2 text-accent">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      {/* Shown only when collapsed. */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t("menu", { name: user.name })}
            className="rounded-pill hidden cursor-pointer group-data-[collapsible=icon]:block"
          >
            <Avatar className="size-10" aria-hidden>
              <AvatarFallback className="bg-accent-tint text-c2 text-accent">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={8}
          className="bg-card border-line shadow-elevated rounded-card-sm w-62 p-2"
        >
          <DropdownMenuLabel className="flex items-center gap-4 px-3 py-3 font-normal">
            <Avatar className="size-14" aria-hidden>
              <AvatarFallback className="bg-muted text-s2 text-ink">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="text-s1 text-ink block truncate">{user.name}</span>
              <span className="text-p3 text-ink-secondary block">{t("roleAdmin")}</span>
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-line mx-1" />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmSignOut(true)}
            className="rounded-small text-p2 text-danger-text focus:bg-danger-tint focus:text-danger-text gap-3 px-3 py-3 [&_svg:not([class*='size-'])]:size-5"
          >
            <LogOut aria-hidden />
            {t("signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="min-w-0 flex-1 group-data-[collapsible=icon]:sr-only">
        <span className="flex items-center gap-2">
          <span className="text-s2 text-ink truncate">{user.name}</span>
          <span className="bg-inverse text-on-inverse text-c3 rounded-xs shrink-0 px-1.5 py-0.5 whitespace-nowrap uppercase">
            {t("roleAdmin")}
          </span>
        </span>
        <span className="text-c1 text-ink-secondary block truncate">
          {user.email}
        </span>
      </span>
      {/* Hidden when collapsed: the popup above has Sign out instead. */}
      <button
        type="button"
        aria-label={t("signOut")}
        title={t("signOut")}
        onClick={() => setConfirmSignOut(true)}
        className="text-ink-muted hover:bg-danger-tint hover:text-danger-text rounded-tag flex size-9 shrink-0 items-center justify-center transition-colors group-data-[collapsible=icon]:hidden"
      >
        <LogOut className="size-5" aria-hidden />
      </button>
      <SignOutDialog
        open={confirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
