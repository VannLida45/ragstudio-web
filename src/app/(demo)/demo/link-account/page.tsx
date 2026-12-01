import type { Metadata } from "next";
import { LinkAccountScreen } from "@/features/auth-demo/screens/link-account-screen";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Link Account" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <LinkAccountScreen
      provider={param(sp.provider) === "github" ? "github" : "google"}
      email={param(sp.email)}
      next={param(sp.next)}
    />
  );
}
