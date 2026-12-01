import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { ACCOUNT_STATUS_PENDING_DELETION } from "@/constants/account";
import {
  ACCOUNT_URL,
  ADMIN_HOME_URL,
  ADMIN_ROLE,
  GET_STARTED_SEEN_COOKIE,
  GET_STARTED_SEEN_MAX_AGE,
  GET_STARTED_URL,
  RETURN_TO_PARAM,
  USER_HOME_URL,
} from "@/constants/auth";
import { getMyAccount, logAccountError } from "@/services/account.service";
import { getMyChatbots } from "@/services/chatbot.service";

// After Keycloak sign in: go back to the page the user wanted, if any.
// Otherwise a user with no chatbots yet goes to Get started (once), admins to
// the admin dashboard, and everyone else to the user dashboard.
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) redirect("/");

  const isAdmin = session.user.roles.includes(ADMIN_ROLE);
  const home = isAdmin ? ADMIN_HOME_URL : USER_HOME_URL;

  // Reading the account is also what creates it: without that first call
  // every other endpoint answers 403 USER_NOT_REGISTERED. Admins are read
  // too, for the same reason, even though the check below skips them.
  const account = await myAccount();

  // An account waiting to be deleted goes to the Profile page, which offers to restore it.
  if (!isAdmin && account?.status === ACCOUNT_STATUS_PENDING_DELETION) {
    redirect(ACCOUNT_URL);
  }

  const next = request.nextUrl.searchParams.get(RETURN_TO_PARAM);
  if (next && isOwnPage(next)) {
    // Sign up already sends the user to Get started: remember it was shown.
    if (next === GET_STARTED_URL) await rememberGetStarted();
    redirect(next);
  }

  // A user with no chatbots yet goes to Get started. It does not matter how
  // long ago the account was made: someone who verifies their email a day
  // later still sees it on their first sign in.
  if (!isAdmin && account && (await shouldGetStarted())) redirect(GET_STARTED_URL);

  redirect(home);
}

/**
 * True the first time a user with no chatbots signs in on this browser.
 * The chatbots are only asked for that first time, not on every sign in.
 */
async function shouldGetStarted() {
  const cookieStore = await cookies();
  if (cookieStore.has(GET_STARTED_SEEN_COOKIE)) return false;
  await rememberGetStarted();
  try {
    return (await getMyChatbots()).length === 0;
  } catch {
    // The list could not be read: go to the dashboard, which shows the error.
    return false;
  }
}

async function rememberGetStarted() {
  const cookieStore = await cookies();
  cookieStore.set(GET_STARTED_SEEN_COOKIE, "1", {
    path: "/",
    maxAge: GET_STARTED_SEEN_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
  });
}

/** If the API can't answer, sign in still works, so this says nothing. */
async function myAccount() {
  try {
    return await getMyAccount();
  } catch (error) {
    logAccountError("sign-in", error);
    return null;
  }
}

/** Only pages on this site: "/chatbots/1" is OK, "//evil.com" or "https://..." is not. */
function isOwnPage(path: string) {
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\");
}
