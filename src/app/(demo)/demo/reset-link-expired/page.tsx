import type { Metadata } from "next";
import { ResetLinkExpiredScreen } from "@/features/auth-demo/screens/password-screens";

export const metadata: Metadata = { title: "Link Expired" };

export default function Page() {
  return <ResetLinkExpiredScreen />;
}
