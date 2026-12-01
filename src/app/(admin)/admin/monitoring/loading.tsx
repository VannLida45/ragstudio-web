import { LoadingScreen } from "@/components/ui/loading-screen";

// Keeps the plain spinner here, so this page does not show the Overview skeleton
// from admin/loading.tsx.
export default function Loading() {
  return <LoadingScreen />;
}
