import type { Metadata } from "next";
import { NoAccountScreen } from "@/features/auth-demo/screens/account-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "No Account Found" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <NoAccountScreen
      provider={param(sp.provider) === "google" ? "google" : "github"}
      email={param(sp.email)}
    />
  );
}
