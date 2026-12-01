import type { Metadata } from "next";
import { MfaSetupScreen } from "@/features/auth-demo/screens/mfa-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Set Up Authenticator" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <MfaSetupScreen email={param(sp.email)} next={param(sp.next)} />;
}
