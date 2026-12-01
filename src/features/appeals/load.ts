// Loads the data of the admin Appeals screens. Server side only.

import { ADMIN_APPEAL_PAGE_SIZE } from "@/constants/appeals";
import { ApiError } from "@/lib/api";
import {
  countAppeals,
  getAppeal,
  getAppeals,
  getPeople,
} from "@/services/admin-appeal.service";
import type {
  AdminAppeal,
  AdminAppealPage,
  AppealCounts,
  AppealStatus,
} from "@/types/appeal";
import { peopleIds, toAdminAppeal, type Person } from "./map";

/**
 * The result of a call, or null when the API refused it, so one failed part
 * does not break the page. Any other error is thrown again, because Next.js
 * uses its own errors to find out that a page must render on each request.
 */
async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

async function loadPeople(ids: string[]) {
  if (ids.length === 0) return new Map<string, Person>();
  const people = await orNull(getPeople(ids));
  return people ? new Map(people.map((person) => [person.userId, person])) : null;
}

/** One page of the table. Throws ApiError when the appeals cannot be loaded. */
export async function loadAppealPage(
  status: AppealStatus | undefined,
  page: number,
): Promise<AdminAppealPage> {
  const result = await getAppeals(status, page, ADMIN_APPEAL_PAGE_SIZE);
  const people = await loadPeople(peopleIds(result.items));
  return {
    appeals: result.items.map((appeal) => toAdminAppeal(appeal, people)),
    totalItems: result.totalItems,
  };
}

/** Pending appeals, and the ones approved and rejected between `from` and `to`. */
export async function loadAppealCounts(from: string, to: string): Promise<AppealCounts> {
  const [pending, approvedThisMonth, rejectedThisMonth] = await Promise.all([
    orNull(countAppeals("PENDING")),
    orNull(countAppeals("APPROVED", from, to)),
    orNull(countAppeals("REJECTED", from, to)),
  ]);
  return { pending, approvedThisMonth, rejectedThisMonth };
}

/** One appeal, for /admin/appeals/[appealId]. Throws ApiError (404 included). */
export async function loadAppeal(id: string): Promise<AdminAppeal> {
  const appeal = await getAppeal(id);
  return toAdminAppeal(appeal, await loadPeople(peopleIds([appeal])));
}
