import { cn } from "@/lib/utils";

/** Colors a value that carries a state, like the appeal status line. */
type ValueTone = "warning" | "danger" | "success";

export type DetailRow = {
  label: string;
  value: React.ReactNode;
  tone?: ValueTone;
};

const VALUE_TONE: Record<ValueTone, string> = {
  warning: "text-warning-text",
  danger: "text-danger-text",
  success: "text-success-text",
};

/** Two-column list of short facts (Appeal ID, Submitted, Status, ...). */
export function AppealDetails({ rows }: { rows: DetailRow[] }) {
  return (
    <dl className="flex flex-col gap-3">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-wrap gap-x-6 gap-y-1">
          <dt className="text-p4 text-ink-secondary w-36 shrink-0">
            {row.label}
          </dt>
          <dd
            className={cn(
              "text-p4 font-bold",
              row.tone ? VALUE_TONE[row.tone] : "text-ink",
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type NoticeTone = "danger" | "warning" | "info" | "success";

const NOTICE_CLASS: Record<NoticeTone, string> = {
  danger: "bg-danger-tint border-danger/20",
  warning: "bg-warning-tint border-warning/30",
  info: "bg-info-tint border-info-text/20",
  success: "bg-success-tint border-success/25",
};

const NOTICE_TITLE_CLASS: Record<NoticeTone, string> = {
  danger: "text-danger-text",
  warning: "text-warning-text",
  info: "text-info-text",
  success: "text-success-text",
};

/** Tinted notice box with a small heading and a paragraph. */
export function NoticeCard({
  tone,
  title,
  children,
}: {
  tone: NoticeTone;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-small border p-5", NOTICE_CLASS[tone])}>
      <h3 className={cn("text-p4 font-bold", NOTICE_TITLE_CLASS[tone])}>
        {title}
      </h3>
      <p className="text-p4 text-ink-body mt-2">{children}</p>
    </section>
  );
}
