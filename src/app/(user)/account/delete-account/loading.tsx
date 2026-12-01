import { DeleteAccountSkeleton } from "@/features/account/components/account-skeleton";

// Shown under the account top bar while the Delete account tab loads.
export default function Loading() {
  return <DeleteAccountSkeleton />;
}
