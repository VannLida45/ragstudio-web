import { percentOf } from "@/features/analytics/format";
import { formatCompact } from "../chart-theme";
import type { ModelTokens } from "../types";
import { ChartCard } from "./chart-card";

// Colors in list order. More models than colors repeat from the start.
const modelColors = ["bg-accent", "bg-warning", "bg-info-text"];

/** One bar split by each model's share of tokens, with a list of the models below. */
export function TokensByModel({ models }: { models: ModelTokens[] }) {
  const total = models.reduce((sum, m) => sum + m.tokens, 0);

  return (
    <ChartCard
      title="Tokens by model"
      description={`Share of ${formatCompact(total)} chat tokens`}
    >
      {models.length === 0 && (
        <p className="text-p3 text-ink-secondary">No token usage in this period.</p>
      )}
      <div className="flex h-4 gap-1" aria-hidden>
        {models.map((m, i) => (
          <span
            key={m.id}
            className={`rounded-xs h-full ${modelColors[i % modelColors.length]}`}
            // The width depends on the data, so it cannot be a Tailwind class.
            style={{ width: `${percentOf(m.tokens, total)}%` }}
          />
        ))}
      </div>

      <ul className="mt-3 flex flex-col gap-3">
        {models.map((m, i) => (
          <li
            key={m.id}
            className="border-line rounded-small flex items-center gap-3 border px-4 py-3"
          >
            <span
              className={`rounded-pill size-2.5 shrink-0 ${modelColors[i % modelColors.length]}`}
              aria-hidden
            />
            <span className="text-p4 text-ink min-w-0 truncate">{m.name}</span>
            <span className="text-s2 text-ink tabular ml-auto">
              {formatCompact(m.tokens)}
            </span>
            <span className="text-c1 text-ink-secondary w-8 text-right">
              {percentOf(m.tokens, total)}%
            </span>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
