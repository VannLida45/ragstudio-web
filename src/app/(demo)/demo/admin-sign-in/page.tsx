import type { Metadata } from "next";
import { SignInScreen } from "@/features/auth-demo/screens/sign-in-screen";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Admin Sign In" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <SignInScreen
      variant="admin"
      next={param(sp.next)}
      email={param(sp.email)}
      state={param(sp.state)}
    />
  );
}
