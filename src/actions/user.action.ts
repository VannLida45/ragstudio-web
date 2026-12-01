"use server";

// Saves for the admin Users screens. Each one calls the user service, then
// refreshes the users pages. It returns the error code to show, because a
// server action hides its message in production.

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  forceLogoutUser,
  reactivateUser,
  resetUserMfa,
  setUserQuota,
  suspendUser,
} from "@/services/admin-user.service";

/** Empty when the call worked. */
export type UserActionResult = { errorCode?: string; status?: number };

export type UserActionKind = "suspend" | "reactivate" | "reset-mfa" | "logout";

async function run(call: () => Promise<unknown>): Promise<UserActionResult> {
  try {
    await call();
    revalidatePath("/admin/users", "layout");
    return {};
  } catch (error) {
    if (error instanceof ApiError) {
      return { errorCode: error.errorCode, status: error.status };
    }
    throw error;
  }
}

export async function runUserAction(
  kind: UserActionKind,
  userId: string,
  reason: string,
) {
  const calls = {
    suspend: suspendUser,
    reactivate: reactivateUser,
    "reset-mfa": resetUserMfa,
    logout: forceLogoutUser,
  };
  return run(() => calls[kind](userId, reason));
}

export async function setQuotaAction(
  userId: string,
  maxBots: number,
  maxStorageBytes: number,
  reason: string,
) {
  return run(() => setUserQuota(userId, maxBots, maxStorageBytes, reason));
}
