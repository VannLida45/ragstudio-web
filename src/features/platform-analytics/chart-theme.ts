// Shared look and number formats for the platform analytics charts.

import type { ChannelKey } from "./types";

export const axisTick = { fill: "var(--ink-muted)", fontSize: 12 };

export const gridStroke = "var(--border-default)";

export const tooltipStyle = {
  contentStyle: {
    background: "var(--bg-card)",
    border: "1px solid var(--border-default)",
    borderRadius: 12,
    fontSize: 12,
  },
  labelStyle: { color: "var(--ink-primary)" },
};

// `dot` is a Tailwind class for legends; `fill` is the same color for Recharts.
// The same colors as the Channel activity card on the Overview (ADMIN_CHANNEL_BAR).
export const channelColor: Record<
  ChannelKey,
  { name: string; dot: string; fill: string; opacity: number }
> = {
  "public-link": { name: "Public link", dot: "bg-accent", fill: "var(--accent)", opacity: 1 },
  "web-widget": { name: "Web widget", dot: "bg-warning", fill: "var(--warning)", opacity: 1 },
  telegram: { name: "Telegram", dot: "bg-neutral-text", fill: "var(--neutral-text)", opacity: 1 },
  playground: { name: "Playground", dot: "bg-success", fill: "var(--success)", opacity: 1 },
};

/**
 * First, middle and last label, shown under the charts.
 * With only 1 or 2 points these are the same label, so each label is kept once
 * (Recharts uses the label in the tick key, and the same key twice is an error).
 */
export function edgeTicks(labels: string[]) {
  const ticks = [
    labels[0],
    labels[Math.floor((labels.length - 1) / 2)],
    labels[labels.length - 1],
  ].filter((label): label is string => Boolean(label));
  return [...new Set(ticks)];
}

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumSignificantDigits: 3,
});

/** 24_800_000 → "24.8M", 1_840_000_000 → "1.84B", 30_000 → "30K". */
export function formatCompact(value: number) {
  return compact.format(value);
}

// Decimal units, as on the other admin screens (1 GB = 1,000,000,000 bytes).
const STORAGE_UNITS = [
  { label: "TB", bytes: 1e12 },
  { label: "GB", bytes: 1e9 },
  { label: "MB", bytes: 1e6 },
  { label: "KB", bytes: 1e3 },
  { label: "B", bytes: 1 },
];

/** The largest unit that `bytes` fills at least once: 2_500_000 → MB. */
export function storageUnit(bytes: number) {
  return STORAGE_UNITS.find((unit) => bytes >= unit.bytes) ?? STORAGE_UNITS[STORAGE_UNITS.length - 1];
}

/** Bytes in the given unit, one decimal: (2_340_000, MB) → "2.3 MB". 0 → "0". */
export function formatStorage(bytes: number, unit = storageUnit(bytes)) {
  if (bytes === 0) return "0";
  return `${Math.round((bytes / unit.bytes) * 10) / 10} ${unit.label}`;
}
