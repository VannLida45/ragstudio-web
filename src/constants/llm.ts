import type { PillTone } from "@/components/ui/status-pill";

export type LlmStatus = "OPERATIONAL" | "DEGRADED";

/** Pill color for each LLM service status. */
export const LLM_STATUS_TONE: Record<LlmStatus, PillTone> = {
  OPERATIONAL: "success",
  DEGRADED: "warning",
};
