import type { Metadata } from "next";
import { VerifyFirstScreen } from "@/features/auth-demo/screens/verify-email-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Verify Your Email First" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <VerifyFirstScreen email={param(sp.email)} />;
}
