/** What the person asked, as a dark bubble on the right. */
export function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      {/* A fixed corner, not a pill, so a message of several lines still looks
          right; long words and links wrap instead of running out. */}
      <p className="rounded-card-sm bg-inverse text-p2 text-on-inverse max-w-2xl px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
        {text}
      </p>
    </div>
  );
}

/** Small mono line above an answer, e.g. "SEARCHED 4 SOURCES · ...". */
export function AnswerMeta({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-c3 text-ink-muted font-mono tracking-widest uppercase">
      {children}
    </p>
  );
}
