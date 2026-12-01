import { ConfigurationSkeleton } from "@/features/configuration/components/configuration-skeleton";

// Shown under the bot header and tab bar while the Configuration tab loads.
export default function Loading() {
  return <ConfigurationSkeleton />;
}
