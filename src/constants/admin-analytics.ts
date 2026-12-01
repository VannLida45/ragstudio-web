// Fixed text and values for the admin analytics data (Overview, monitoring cards, Analytics).

import type { PillTone } from "@/components/ui/status-pill";
import type { AnalyticsChannel } from "@/features/analytics/types";

/** Channel names in the admin analytics, in the order the cards list them. */
export const ADMIN_CHANNEL_ORDER: AnalyticsChannel[] = [
  "PUBLIC_LINK",
  "WIDGET",
  "TELEGRAM",
  "PLAYGROUND",
];

export const ADMIN_CHANNEL_LABEL: Record<AnalyticsChannel, string> = {
  PUBLIC_LINK: "Public link",
  WIDGET: "Web widget",
  TELEGRAM: "Telegram",
  PLAYGROUND: "Playground",
};

/** Bar color of each channel in the Channel activity card. */
export const ADMIN_CHANNEL_BAR: Record<AnalyticsChannel, string> = {
  PUBLIC_LINK: "bg-accent",
  WIDGET: "bg-warning",
  TELEGRAM: "bg-neutral-text",
  PLAYGROUND: "bg-success",
};

export type LlmHealthStatus = "HEALTHY" | "DOWN";

/** Pill color of the LLM server status. */
export const LLM_HEALTH_TONE: Record<LlmHealthStatus, PillTone> = {
  HEALTHY: "success",
  DOWN: "danger",
};

/** Status of one model on GET /api/admin/analytics/llm-health. */
export type LlmModelStatus = "OPERATIONAL" | "DEGRADED" | "DOWN" | "NOT_INSTALLED";

/** Pill color and text of a model's status. */
export const LLM_MODEL_STATUS: Record<LlmModelStatus, { tone: PillTone; label: string }> = {
  OPERATIONAL: { tone: "success", label: "Operational" },
  DEGRADED: { tone: "warning", label: "Degraded" },
  DOWN: { tone: "danger", label: "Down" },
  NOT_INSTALLED: { tone: "neutral", label: "Not installed" },
};

export const MONITORING_COPY = {
  /** Shown in a card whose data could not be loaded. */
  loadFailed: "This could not be loaded. Reload the page to try again.",
  noMessagesThisWeek: "No messages in the last 7 days.",
  weeklyChange: (channel: string, percent: number) =>
    `${channel} traffic is ${percent >= 0 ? "up" : "down"} ${Math.abs(percent)}% vs last week.`,
  weeklyNew: (channel: string) => `${channel} had no messages last week.`,
  /** Average answer time of a model, per window. A window with no calls shows "—". */
  latencyWindows: [
    { key: "last24hMs", label: "24 h" },
    { key: "last7dMs", label: "7 d" },
    { key: "last30dMs", label: "30 d" },
  ] as const,
  /** A model the health check does not list. */
  noStatus: "No data",
  noSessionsToday: "No sessions yet today.",
} as const;
