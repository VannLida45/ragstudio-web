import { LoadingScreen } from "@/components/ui/loading-screen";

// Fallback for pages with no sidebar or header of their own.
export default function Loading() {
  return <LoadingScreen fullscreen />;
}
