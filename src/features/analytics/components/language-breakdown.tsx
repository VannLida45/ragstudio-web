"use client";

import { useTranslations } from "@/i18n/client";
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber, percentOf } from "../format";
import type { LanguageKey, LanguageStat } from "../types";

// `dot` is a Tailwind class for the list; `fill` is the same color for the chart.
const languageColor: Record<LanguageKey, { dot: string; fill: string }> = {
  km: { dot: "bg-accent", fill: "var(--accent)" },
  en: { dot: "bg-info-text", fill: "var(--info-text)" },
  ko: { dot: "bg-warning", fill: "var(--warning)" },
};

/** The card shown when the mouse is over a slice: that language, its messages and share. */
function SliceTooltip({
  language,
  total,
}: {
  language?: LanguageStat;
  total: number;
}) {
  const t = useTranslations("analytics");
  if (!language) return null;

  return (
    <div className="bg-card border-line rounded-small shadow-elevated border px-3 py-2 whitespace-nowrap">
      <p className="text-p4 text-ink flex items-center gap-2 font-bold">
        <span
          className={`rounded-pill size-3 shrink-0 ${languageColor[language.key].dot}`}
          aria-hidden
        />
        {t(`languages.${language.key}`)}
      </p>
      <p className="text-c1 text-ink-secondary mt-0.5">
        {t("languageBreakdown.messagesShare", {
          count: language.messages,
          percent: percentOf(language.messages, total),
        })}
      </p>
    </div>
  );
}

/**
 * Donut of guest messages per reply language (Khmer, English, Korean), with each
 * language's share below. Playground messages are not counted.
 */
export function LanguageBreakdown({
  languages,
}: {
  languages: LanguageStat[];
}) {
  const t = useTranslations("analytics");
  const total = languages.reduce((sum, l) => sum + l.messages, 0);
  // Recharts reads each slice's color from its `fill` field.
  const slices = languages.map((l) => ({
    ...l,
    name: l.key,
    fill: languageColor[l.key].fill,
  }));

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle h-full border p-6">
      <h2 className="text-s1 text-ink">{t("languageBreakdown.title")}</h2>
      <p className="text-p3 text-ink-secondary">
        {t("languageBreakdown.subtitle")}{" "}
        <span className="text-c2 text-ink-muted">{t("common.utc")}</span>
      </p>

      {/* Donut on the left, the list on the right (stacked on phones). */}
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        {/* Hover shows a slice's numbers. Keyboard users get the same numbers from the list below. */}
        <div
          className="relative size-44 shrink-0"
          // A click would focus the slice, and the browser draws a box around it.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart accessibilityLayer={false}>
              <Tooltip
                isAnimationActive={false}
                allowEscapeViewBox={{ x: true, y: true }}
                wrapperStyle={{ zIndex: 10 }}
                content={({ active, payload }) =>
                  active ? (
                    <SliceTooltip
                      language={payload?.[0]?.payload}
                      total={total}
                    />
                  ) : null
                }
              />
              <Pie
                data={slices}
                dataKey="messages"
                nameKey="name"
                innerRadius="72%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={2}
                stroke="none"
                isAnimationActive="auto"
                animationDuration={900}
                rootTabIndex={-1}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h5 text-ink tabular">
              {formatNumber(total)}
            </span>
            <span className="text-c1 text-ink-secondary">
              {t("languageBreakdown.messages")}
            </span>
          </div>
        </div>
      <ul className="divide-line w-full min-w-0 flex-1 divide-y">
        {languages.map((l) => (
          <li key={l.key} className="flex items-center gap-3 py-3">
            <span
              className={`rounded-pill size-3 shrink-0 ${languageColor[l.key].dot}`}
              aria-hidden
            />
            <p className="text-p4 text-ink">{t(`languages.${l.key}`)}</p>
            <span className="bg-muted rounded-pill text-c1 text-ink-body ml-auto px-2 py-0.5">
              {percentOf(l.messages, total)}%
            </span>
            <span className="text-s2 text-ink tabular w-14 text-right">
              {formatNumber(l.messages)}
            </span>
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}
