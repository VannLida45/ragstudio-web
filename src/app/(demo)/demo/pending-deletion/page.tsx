import type { Metadata } from "next";
import { PendingDeletionScreen } from "@/features/auth-demo/screens/account-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Account Pending Deletion" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <PendingDeletionScreen email={param(sp.email)} />;
}
