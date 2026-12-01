import { UsersList } from "@/features/users/components/users-list";
import {
  buildUsersQuery,
  DEFAULT_USERS_FILTERS,
} from "@/features/users/filters";
import { loadUsersPage, loadUsersSummary } from "@/features/users/load";
import { ApiError } from "@/lib/api";

export default async function Page() {
  const now = new Date();
  const query = buildUsersQuery(DEFAULT_USERS_FILTERS, 0, now);
  const [summary, data] = await Promise.all([
    loadUsersSummary(),
    // When the first page fails, the list asks again in the browser and shows the error.
    loadUsersPage(query, now).catch((error) => {
      if (error instanceof ApiError) return null;
      throw error;
    }),
  ]);

  return (
    <UsersList
      summary={summary}
      initial={{
        query,
        data,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }}
    />
  );
}
