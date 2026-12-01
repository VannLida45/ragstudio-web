import type { AccountTab } from "@/features/account/components/account-tabs";

// Tabs of the user "Account and security" pages.
// Admins have no tabs: they get one "Security setting" page at /admin/security.
// `key` is the tab's name in messages/<locale>/account.json ("tabs").
export const USER_ACCOUNT_TABS: AccountTab[] = [
  { key: "profile", href: "/account" },
  { key: "security", href: "/account/security" },
  { key: "sessions", href: "/account/sessions" },
  { key: "linkedAccounts", href: "/account/linked-accounts" },
  { key: "deleteAccount", href: "/account/delete-account" },
];

export const USER_SESSIONS_HREF = "/account/sessions";
export const USER_SECURITY_HREF = "/account/security";
export const LINKED_ACCOUNTS_HREF = "/account/linked-accounts";
export const ADMIN_SECURITY_HREF = "/admin/security";
