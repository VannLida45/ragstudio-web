import type { PillTone } from "@/components/ui/status-pill";

// Reported answers (guest reports an answer, owner resolves or dismisses it).

export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";

export const REPORT_STATUS_TONE: Record<ReportStatus, PillTone> = {
  OPEN: "info",
  RESOLVED: "success",
  DISMISSED: "neutral",
};

// TODO: confirm the full list of report reasons with the team.
export type ReportReason = "INACCURATE" | "UNHELPFUL";

/** Text color for each reason in the reports table. */
export const REPORT_REASON_COLOR: Record<ReportReason, string> = {
  INACCURATE: "text-danger-text",
  UNHELPFUL: "text-warning-text",
};

/** Channels a guest can report from. Playground answers cannot be reported. */
export type ReportChannel = "public-link" | "web-widget" | "telegram";

export const REPORT_CHANNEL_LABEL: Record<ReportChannel, string> = {
  "public-link": "Public link",
  "web-widget": "Web widget",
  telegram: "Telegram",
};
