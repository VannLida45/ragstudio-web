"use client";

// Unexpected error on the public chat page.
// Paused / disabled / owner suspended are normal states: show them in page.tsx.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="p-8">
      <p>Something went wrong.</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
