import { SessionsSkeleton } from "@/features/account/components/account-skeleton";

// Shown under the account top bar while the Sessions tab loads.
export default function Loading() {
  return <SessionsSkeleton />;
}
