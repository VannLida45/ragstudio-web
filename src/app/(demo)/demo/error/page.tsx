import type { Metadata } from "next";
import { ErrorScreen } from "@/features/auth-demo/screens/other-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Something Went Wrong" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <ErrorScreen type={param(sp.type)} />;
}
