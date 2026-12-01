import { PlatformAnalytics } from "@/features/platform-analytics/components/platform-analytics";
import { loadPlatformAnalytics } from "@/features/platform-analytics/load";

export default async function Page() {
  const data = await loadPlatformAnalytics(new Date());
  return <PlatformAnalytics data={data} />;
}
