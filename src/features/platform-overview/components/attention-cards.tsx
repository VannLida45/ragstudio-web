import Link from "next/link";
import { CountUp } from "@/components/ui/count-up";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type AttentionCardProps = {
  eyebrow: string;
  /** Null when the number could not be loaded. */
  count: number | null;
  note: string;
  action: string;
  href: string;
};

function AttentionCard({ eyebrow, count, note, action, href }: AttentionCardProps) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex items-end justify-between gap-4 border p-6">
      <div>
        <p className="text-eyebrow text-ink-secondary font-mono uppercase">
          {eyebrow}
        </p>
        <p className="text-h2 text-ink tabular mt-2">
          {count === null || count === undefined ? "—" : <CountUp value={count} />}
        </p>
        <p className="text-p3 text-ink-secondary mt-2">{note}</p>
      </div>
      <Button asChild className="rounded-pill text-btn-sm h-10 px-5">
        <Link href={href}>
          {action}
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    </section>
  );
}

/**
 * Two cards that send the admin to reports and appeals that need an answer.
 * A null number could not be loaded.
 */
export function AttentionCards({
  openReports,
  reportedChatbots,
  pendingAppeals,
}: {
  openReports: number | null;
  reportedChatbots: number | null;
  pendingAppeals: number | null;
}) {
  return (
    <div className="motion-stagger grid gap-5 md:grid-cols-2">
      <AttentionCard
        eyebrow="Open reports"
        count={openReports}
        note={`Reported answers across ${reportedChatbots ?? "—"} chatbots`}
        action="Review reports"
        href="/admin/moderation"
      />
      <AttentionCard
        eyebrow="Pending appeals"
        count={pendingAppeals}
        note="Owners waiting for a response"
        action="Review appeals"
        href="/admin/appeals"
      />
    </div>
  );
}
