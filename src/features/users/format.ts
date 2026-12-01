// Text and color helpers for the admin users pages.

import type { PillTone } from "@/components/ui/status-pill";
import type { UserStatus } from "@/constants/users";
import type { ApiUserQuota } from "./types";
import { bytesToGb } from "./units";

export const USER_STATUS_PILL_TONE: Record<UserStatus, PillTone> = {
  ACTIVE: "success",
  UNVERIFIED: "neutral",
  SUSPENDED: "danger",
  PENDING_DELETION: "danger",
};

/** 1.9 → "1.9 GB", 2 → "2 GB". */
export function formatGb(gb: number) {
  return `${Number(gb.toFixed(1))} GB`;
}

/** "3 bots · 2 GB". */
export function formatQuota(quota: ApiUserQuota) {
  return `${quota.maxBots} bots · ${formatGb(bytesToGb(quota.maxStorageBytes))}`;
}
