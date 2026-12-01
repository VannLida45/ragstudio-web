import type { Metadata } from "next";
import { AccountSuspendedScreen } from "@/features/auth-demo/screens/account-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Account Suspended" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <AccountSuspendedScreen email={param(sp.email)} />;
}
