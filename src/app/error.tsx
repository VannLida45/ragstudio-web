"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

// Shown when a page crashes. It replaces the page and its sidebar,
// but not the root layout (see global-error.tsx for that).
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <ErrorScreen error={error} retry={retry} />;
}
