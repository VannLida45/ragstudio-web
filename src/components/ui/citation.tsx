type CitationProps = {
  n: number;
  /** When given, the chip becomes a button that opens that source. */
  onClick?: () => void;
  active?: boolean;
};

const base =
  "rounded-xs text-c3 text-ink mx-1 inline-flex min-w-5 items-center justify-center border px-1 align-middle font-mono";

/** Small numbered chip that points to a source, shown inside answer text. */
export function Citation({ n, onClick, active = false }: CitationProps) {
  const label = (
    <>
      <span className="sr-only">Source </span>
      {n}
    </>
  );

  if (!onClick) {
    return <span className={`${base} border-line`}>{label}</span>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${base} transition-colors ${
        active ? "border-line-strong bg-muted" : "border-line hover:bg-subtle"
      }`}
    >
      {label}
    </button>
  );
}
