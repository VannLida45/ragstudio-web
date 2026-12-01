"use client"; // needs the current path (active item) and the collapse state

import { ChevronsUpDown, PanelLeft, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "@/i18n/client";
import logoDark from "@/components/icons/ragstudio-logo-dark.png";
import logoLight from "@/components/icons/ragstudio-logo-light.png";

export type SidebarLink = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Only active on this exact path (for index pages like /admin). */
  exact?: boolean;
  /** Small count shown on the right, e.g. open reports. */
  badge?: number;
};

export type SidebarUser = {
  name: string;
  email: string;
  role: string;
  /** When set, the user card is a link (with the up/down arrows). */
  href?: string;
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** App sidebar: logo, one section of links, optional bottom links, signed-in user. Can collapse to icons only. */
export function Sidebar({
  section,
  links,
  bottomLinks = [],
  user,
}: {
  section: string;
  links: SidebarLink[];
  bottomLinks?: SidebarLink[];
  user: SidebarUser;
}) {
  const pathname = usePathname();
  const t = useTranslations("layout.sidebar");
  const [collapsed, setCollapsed] = useState(false);

  function renderLink({ label, href, icon: Icon, exact, badge }: SidebarLink) {
    const active = exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          title={collapsed ? label : undefined}
          className={`rounded-small relative flex h-12 items-center gap-3 px-4 transition-colors ${
            collapsed ? "justify-center" : ""
          } ${
            active
              ? "bg-inverse text-on-inverse text-s2"
              : "text-p2 text-ink-body hover:bg-subtle hover:text-ink"
          }`}
        >
          <Icon size={18} aria-hidden />
          <span className={collapsed ? "sr-only" : "flex-1 truncate"}>
            {label}
          </span>
          {badge !== undefined &&
            (collapsed ? (
              <span className="bg-danger absolute top-2 right-2 size-2 rounded-full">
                <span className="sr-only">{badge}</span>
              </span>
            ) : (
              <span className="bg-muted text-ink-secondary text-c2 rounded-tag px-2 py-0.5">
                {badge}
              </span>
            ))}
        </Link>
      </li>
    );
  }

  const card = (
    <>
      <span className="bg-accent-tint text-accent text-p4 flex size-10 shrink-0 items-center justify-center rounded-full">
        {initials(user.name)}
      </span>
      {collapsed ? (
        <span className="sr-only">{user.name}</span>
      ) : (
        <>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-s2 text-ink truncate">{user.name}</span>
              <span className="bg-inverse text-on-inverse text-c3 rounded-xs px-1.5 py-0.5">
                {user.role}
              </span>
            </span>
            <span className="text-c1 text-ink-secondary block truncate">
              {user.email}
            </span>
          </span>
          {user.href && (
            <ChevronsUpDown
              size={16}
              className="text-ink-muted shrink-0"
              aria-hidden
            />
          )}
        </>
      )}
    </>
  );
  const cardClass = `rounded-small flex items-center gap-3 p-2 ${
    collapsed ? "justify-center" : ""
  }`;

  return (
    <aside
      className={`border-line bg-page sticky top-0 flex h-dvh shrink-0 flex-col border-r transition-[width] ${
        collapsed ? "w-20" : "w-72"
      }`}
    >
      <div
        className={`flex h-20 items-center px-5 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {!collapsed && (
          <Link href="/" aria-label={t("home")}>
            <Image
              src={logoLight}
              alt="RAGStudio"
              priority
              className="h-11 w-auto dark:hidden"
            />
            <Image
              src={logoDark}
              alt="RAGStudio"
              priority
              className="hidden h-11 w-auto dark:block"
            />
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? t("expand") : t("collapse")}
          aria-expanded={!collapsed}
          className="rounded-small text-ink-muted hover:bg-subtle hover:text-ink flex size-9 items-center justify-center transition-colors"
        >
          <PanelLeft size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 pt-4">
        {!collapsed && (
          <p className="text-eyebrow text-ink-muted mb-3 px-3 uppercase">
            {section}
          </p>
        )}
        <ul className="space-y-1">{links.map(renderLink)}</ul>
      </nav>

      {bottomLinks.length > 0 && (
        <ul className="space-y-1 px-4 pb-2">{bottomLinks.map(renderLink)}</ul>
      )}

      <div className="border-line mx-4 border-t py-4">
        {user.href ? (
          <Link
            href={user.href}
            title={collapsed ? user.name : undefined}
            className={`${cardClass} hover:bg-subtle transition-colors`}
          >
            {card}
          </Link>
        ) : (
          <div title={collapsed ? user.name : undefined} className={cardClass}>
            {card}
          </div>
        )}
      </div>
    </aside>
  );
}
