import { NextResponse, type NextRequest } from "next/server";
import { auth, signOut } from "@/auth";
import { DELETE_GRACE_DAYS } from "@/constants/account";
import {
  ACCOUNT_DELETED_COOKIE,
  ACCOUNT_DELETED_COOKIE_SECONDS,
  ACCOUNT_DELETED_URL,
  SIGN_IN_URL,
} from "@/constants/auth";
import { DEMO_SESSION_COOKIE } from "@/constants/auth-demo";
import { isAuthDemo, readDemoSession } from "@/features/auth-demo/config";
import { getMyAccount } from "@/services/account.service";

// Runs after the account was deleted: signs the user out, then opens the
// "scheduled for deletion" page. A short cookie tells that page what to show,
// so it does not open for anyone who did not just delete an account.
export async function POST(request: NextRequest) {
  const email = isAuthDemo
    ? readDemoSession(request.cookies)?.email
    : (await auth())?.user?.email;

  // Paths stay relative: see the note in src/app/auth/sign-out/route.ts
  if (!email) {
    return new NextResponse(null, { status: 303, headers: { Location: SIGN_IN_URL } });
  }

  // Read this first: signing out removes the token.
  const requestedAt = await readDeletionRequestedAt();

  // Also ends the Keycloak session (src/auth.ts, events.signOut)
  if (!isAuthDemo) await signOut({ redirect: false });

  const deleteOn = new Date(
    requestedAt + DELETE_GRACE_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: ACCOUNT_DELETED_URL },
  });
  response.cookies.set(ACCOUNT_DELETED_COOKIE, JSON.stringify({ email, deleteOn }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ACCOUNT_DELETED_COOKIE_SECONDS,
  });
  if (isAuthDemo) response.cookies.delete(DEMO_SESSION_COOKIE);
  return response;
}

/** When the API says the delete was requested. If it can't say, this moment is close enough. */
async function readDeletionRequestedAt() {
  if (isAuthDemo) return Date.now();
  try {
    const { deletionRequestedAt } = await getMyAccount();
    return deletionRequestedAt ? new Date(deletionRequestedAt).getTime() : Date.now();
  } catch {
    return Date.now();
  }
}
