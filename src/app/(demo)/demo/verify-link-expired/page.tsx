import type { Metadata } from "next";
import { VerifyLinkExpiredScreen } from "@/features/auth-demo/screens/verify-email-screens";

export const metadata: Metadata = { title: "Link Expired" };

export default function Page() {
  return <VerifyLinkExpiredScreen />;
}
