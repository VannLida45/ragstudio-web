import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCOUNT_URL, RETURN_TO_PARAM, SIGN_IN_URL, USER_HOME_URL } from "@/constants/auth";
import { DEMO_URLS } from "@/constants/auth-demo";
import { AccountDeletedScreen } from "@/features/account/components/account-deleted-screen";
import { getSessionRole, readDeletedAccount } from "@/features/account/session";
import { isAuthDemo } from "@/features/auth-demo/config";

export const metadata: Metadata = { title: "Account scheduled for deletion" };

export default async function Page() {
  // Signed in again (the account was restored): this page no longer applies.
  if (await getSessionRole()) redirect(USER_HOME_URL);

  const deleted = readDeletedAccount(await cookies());
  // Only for someone who just deleted their account.
  if (!deleted) redirect(SIGN_IN_URL);

  // The user is signed out, so Keycloak asks for the password first. Then the
  // Profile page offers to restore. The demo has no password step here.
  const restoreHref = isAuthDemo
    ? `${DEMO_URLS.pendingDeletion}?email=${encodeURIComponent(deleted.email)}`
    : `${SIGN_IN_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(ACCOUNT_URL)}`;

  return (
    <AccountDeletedScreen
      email={deleted.email}
      deleteOn={deleted.deleteOn}
      restoreHref={restoreHref}
    />
  );
}
