import { LinkedAccountsSkeleton } from "@/features/account/components/account-skeleton";

// Shown under the account top bar while the Linked accounts tab loads.
export default function Loading() {
  return <LinkedAccountsSkeleton />;
}
