"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronsUpDown, Lock, LogOut } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useProfilePhoto } from "@/hooks/use-profile-photo";
import { SignOutDialog } from "./sign-out-dialog";

type UserAccountMenuProps = {
  user: { name: string; email: string; image?: string | null };
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

/** User box at the bottom of the sidebar. Click it to open the account popup. */
export function UserAccountMenu({ user }: UserAccountMenuProps) {
  const t = useTranslations("layout.account");
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const photo = useProfilePhoto(user.image ?? null);

  return (
    <SidebarMenu>
      <SignOutDialog
        open={confirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={t("menu", { name: user.name })}
              className="rounded-small data-[state=open]:bg-subtle h-auto gap-3 p-2 group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2!"
            >
              <Avatar className="size-10" aria-hidden>
                {photo && <AvatarImage src={photo} alt="" />}
                <AvatarFallback className="bg-accent-tint text-c2 text-accent">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <span className="flex items-center gap-2">
                  <span className="text-s2 text-ink truncate">{user.name}</span>
                  <span className="bg-inverse text-on-inverse text-c3 rounded-xs shrink-0 px-1.5 py-0.5 whitespace-nowrap uppercase">
                    {t("roleUser")}
                  </span>
                </span>
                <span className="text-c1 text-ink-secondary block truncate">
                  {user.email}
                </span>
              </span>
              <ChevronsUpDown
                className="text-ink-muted size-4 shrink-0 group-data-[collapsible=icon]:hidden"
                aria-hidden
              />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="bg-card border-line shadow-elevated rounded-card-sm w-62 p-2"
          >
            <DropdownMenuLabel className="flex items-center gap-4 px-3 py-3 font-normal">
              <Avatar className="size-14" aria-hidden>
                {photo && <AvatarImage src={photo} alt="" />}
                <AvatarFallback className="bg-muted text-s2 text-ink">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span className="text-s1 text-ink block truncate">
                  {user.name}
                </span>
                <span className="text-p3 text-ink-secondary block">{t("roleUser")}</span>
              </span>
            </DropdownMenuLabel>

            <DropdownMenuSeparator className="bg-line mx-1" />

            <DropdownMenuItem
              asChild
              className="rounded-small text-p2 text-ink gap-3 px-3 py-3 [&_svg:not([class*='size-'])]:size-5"
            >
              <Link href="/account">
                <Lock aria-hidden />
                {t("accountAndSecurity")}
              </Link>
            </DropdownMenuItem>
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
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
