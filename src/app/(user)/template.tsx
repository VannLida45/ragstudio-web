// Remounts on every page change (a layout does not), so each owner page settles
// in with a short fade and rise. The wrapper keeps the flex column of <main>,
// so full-height pages such as the Playground stay full height.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="motion-page-in flex min-h-0 flex-1 flex-col">
      {children}
    </div>
  );
}
