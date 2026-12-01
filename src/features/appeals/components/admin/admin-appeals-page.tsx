import { PageHeader } from "@/components/layout/page-header";
import { ADMIN_APPEAL_COPY, APPEAL_FILTER_ALL } from "@/constants/appeals";
import { currentTimeZone } from "@/features/audit-log/dates";
import { ApiError } from "@/lib/api";
import type { AdminAppeal } from "@/types/appeal";
import { loadAppealCounts, loadAppealPage } from "../../load";
import { monthRange } from "../../month";
import { AdminAppealList } from "./admin-appeal-list";

/**
 * The admin Appeals screen with its first page loaded on the server. Both
 * /admin/appeals and /admin/appeals/[appealId] use it. "This month" uses the
 * server's time zone here; the list asks again if the admin's browser is in
 * another one.
 */
export async function AdminAppealsPage({ initialAppeal }: { initialAppeal?: AdminAppeal }) {
  const timeZone = currentTimeZone();
  const range = monthRange(new Date(), timeZone);
  const query = { status: APPEAL_FILTER_ALL, page: 0 };
  const [data, counts] = await Promise.all([
    // When the first page fails, the list asks again in the browser and shows the error.
    loadAppealPage(undefined, 0).catch((error) => {
      if (error instanceof ApiError) return null;
      throw error;
    }),
    loadAppealCounts(range.from, range.to),
  ]);

  return (
    <>
      <PageHeader
        title={ADMIN_APPEAL_COPY.title}
        description={ADMIN_APPEAL_COPY.description}
      />
      <AdminAppealList
        initial={{ query, data, counts, range, timeZone }}
        initialAppeal={initialAppeal}
      />
    </>
  );
}
