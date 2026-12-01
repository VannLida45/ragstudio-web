import { LoadingScreen } from "@/components/ui/loading-screen";

// Public link and widget pages fill the window, so the ring does too.
export default function Loading() {
  return <LoadingScreen fullscreen />;
}
