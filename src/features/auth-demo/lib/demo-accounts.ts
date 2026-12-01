// Demo accounts for the demo auth screens (browser only).
// Follows the authentication workflow: a wrong password shows an error, too many
// tries lock the account, and a new sign-up must verify its email before signing in.
// MOCK: kept in this browser (localStorage) and a session cookie. Not secure.

import { GET_STARTED_URL, USER_HOME_URL } from "@/constants/auth";
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  DEMO_SESSION_COOKIE,
  DEMO_SOCIAL,
  DEMO_URLS as U,
  LOCKOUT_SECONDS,
  MAX_ATTEMPTS,
  MAX_LOCKOUT_SECONDS,
  type DemoAccountStatus,
  type DemoProvider,
  type DemoRole,
} from "@/constants/auth-demo";

type Account = {
  email: string;
  name: string;
  password: string;
  role: DemoRole;
  status: DemoAccountStatus;
  mfaEnabled?: boolean;
};

const STORAGE_KEY = "ragstudio:demo-accounts";

type Store = {
  /** People who signed up on the demo screens */
  signedUp: Account[];
  /** New passwords set with "Reset password", per email */
  passwords: Record<string, string>;
  /** Wrong passwords in a row, per email (kept after a lock, so the next lock is longer) */
  fails: Record<string, number>;
  /** Lock end time (ms), per email */
  lockedUntil: Record<string, number>;
  /** Admins who already set up MFA (they get "Enter code" next time) */
  mfaReady: string[];
  /** Emails that opened their verification link */
  verified: string[];
  /** Emails that pressed "Restore account" */
  restored: string[];
  /** Emails that deleted their account on the Delete account tab */
  deleted: string[];
  /** Social accounts already linked to a RAGStudio account */
  linked: DemoProvider[];
};

function load(): Store {
  const empty: Store = {
    signedUp: [],
    passwords: {},
    fails: {},
    lockedUntil: {},
    mfaReady: [],
    verified: [],
    restored: [],
    deleted: [],
    linked: [],
  };
  try {
    return {
      ...empty,
      ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"),
    };
  } catch {
    // Storage blocked: start fresh
    return empty;
  }
}

function save(store: Store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage blocked: the demo still works, it just forgets between pages
  }
}

const normalize = (email: string) => email.trim().toLowerCase();

function findAccount(store: Store, email: string): Account | undefined {
  const key = normalize(email);
  const demo = DEMO_ACCOUNTS.find((a) => a.email === key);
  const account = demo
    ? { ...demo, password: DEMO_PASSWORD }
    : store.signedUp.find((a) => a.email === key);
  if (!account) return undefined;

  const isNowActive =
    (account.status === "unverified" && store.verified.includes(key)) ||
    (account.status === "deleting" && store.restored.includes(key));
  return {
    ...account,
    password: store.passwords[key] ?? account.password,
    // A deleted account stays pending deletion until the user restores it.
    status: store.deleted.includes(key)
      ? "deleting"
      : isNowActive
        ? "active"
        : account.status,
  };
}

export type SignInResult =
  | { kind: "ok"; role: DemoRole; name: string; hasMfa: boolean }
  | { kind: "unverified" | "suspended" | "deleting" }
  | { kind: "wrong"; attemptsLeft?: number }
  | { kind: "locked"; secondsLeft: number };

/** Workflow step "Check account status". */
function checkStatus(store: Store, account: Account): SignInResult {
  if (account.status !== "active") return { kind: account.status };
  return {
    kind: "ok",
    role: account.role,
    name: account.name,
    hasMfa: !!account.mfaEnabled || store.mfaReady.includes(account.email),
  };
}

/** 5 wrong = 1 min, 6 wrong = 2 min, ... never more than 15 min. */
function lockSecondsFor(fails: number) {
  if (fails < MAX_ATTEMPTS) return 0;
  return Math.min(
    MAX_LOCKOUT_SECONDS,
    LOCKOUT_SECONDS * (fails - MAX_ATTEMPTS + 1),
  );
}

/** Checks an email and password like Keycloak would. */
export function checkSignIn(email: string, password: string): SignInResult {
  const store = load();
  const key = normalize(email);
  const account = findAccount(store, key);

  const lockLeft = Math.ceil(
    ((store.lockedUntil[key] ?? 0) - Date.now()) / 1000,
  );
  if (lockLeft > 0) return { kind: "locked", secondsLeft: lockLeft };

  // Unknown email: same message as a wrong password, and nothing to count
  if (!account) return { kind: "wrong" };

  if (account.password !== password) {
    const fails = (store.fails[key] ?? 0) + 1;
    const lockSeconds = lockSecondsFor(fails);
    store.fails[key] = fails;
    if (lockSeconds > 0) {
      store.lockedUntil[key] = Date.now() + lockSeconds * 1000;
    }
    save(store);
    return lockSeconds > 0
      ? { kind: "locked", secondsLeft: lockSeconds }
      : { kind: "wrong", attemptsLeft: MAX_ATTEMPTS - fails };
  }

  delete store.fails[key];
  delete store.lockedUntil[key];
  save(store);
  return checkStatus(store, account);
}

/** Only pages on this site: "/chatbots/1" is OK, "//evil.com" is not. */
function isOwnPage(path: string | undefined): path is string {
  return (
    !!path &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\")
  );
}

/**
 * The page to open after a correct password or a linked social account.
 * Signs the user in when no more steps are needed. Undefined for a wrong
 * password or a lock, because the user stays on the same page.
 */
export function urlAfterSignIn(
  email: string,
  result: SignInResult,
  next?: string,
): string | undefined {
  const key = encodeURIComponent(normalize(email));
  switch (result.kind) {
    case "unverified":
      return `${U.verifyFirst}?email=${key}`;
    case "suspended":
      return `${U.accountSuspended}?email=${key}`;
    case "deleting":
      return `${U.pendingDeletion}?email=${key}`;
    case "ok": {
      // Admins must use MFA. Users only when they turned it on.
      if (result.role === "admin" || result.hasMfa) {
        const page = result.hasMfa ? U.mfa : U.mfaSetup;
        const nextParam = isOwnPage(next)
          ? `&next=${encodeURIComponent(next)}`
          : "";
        return `${page}?email=${key}${nextParam}`;
      }
      setDemoSession({ email, name: result.name, role: "user" });
      return isOwnPage(next) ? next : USER_HOME_URL;
    }
    default:
      return undefined;
  }
}

function linkAccountUrl(provider: DemoProvider, next?: string) {
  const email = encodeURIComponent(DEMO_SOCIAL[provider].email);
  const nextParam = isOwnPage(next) ? `&next=${encodeURIComponent(next)}` : "";
  return `${U.linkAccount}?provider=${provider}&email=${email}${nextParam}`;
}

/** Google / GitHub on the Sign In page: returns the page to open. */
export function socialSignInUrl(provider: DemoProvider, next?: string): string {
  const store = load();
  const { email } = DEMO_SOCIAL[provider];
  const account = findAccount(store, email);

  if (!account) {
    return `${U.noAccount}?provider=${provider}&email=${encodeURIComponent(email)}`;
  }
  if (!store.linked.includes(provider)) return linkAccountUrl(provider, next);
  return urlAfterSignIn(email, checkStatus(store, account), next) ?? U.signIn;
}

/** Google / GitHub on the Sign Up page: returns the page to open. */
export function socialSignUpUrl(provider: DemoProvider): string {
  const store = load();
  const { email, name } = DEMO_SOCIAL[provider];

  // The email already has an account: same steps as signing in
  if (findAccount(store, email)) return socialSignInUrl(provider);

  store.signedUp.push({
    email,
    name,
    password: "",
    role: "user",
    status: "active",
  });
  store.linked.push(provider);
  save(store);
  setDemoSession({ email, name, role: "user" });
  return GET_STARTED_URL;
}

/** "Confirm & link": next time this social account signs in directly. */
export function linkProvider(provider: DemoProvider) {
  const store = load();
  if (!store.linked.includes(provider)) store.linked.push(provider);
  save(store);
}

/** Name of a known account (demo or signed up), for the session. */
export function accountName(email: string) {
  return findAccount(load(), email)?.name ?? email;
}

/** Role of a known account, for the MFA screens. */
export function accountRole(email: string): DemoRole {
  return findAccount(load(), email)?.role ?? "admin";
}

/** Saves a new sign-up, which must verify its email. False when the email is already used. */
export function signUp(name: string, email: string, password: string): boolean {
  const store = load();
  if (findAccount(store, email)) return false;
  store.signedUp.push({
    email: normalize(email),
    name: name.trim(),
    password,
    role: "user",
    status: "unverified",
  });
  save(store);
  return true;
}

/** The verification link was opened: the account becomes active and is signed in. */
export function verifyEmail(email: string) {
  const store = load();
  const key = normalize(email);
  if (!store.verified.includes(key)) store.verified.push(key);
  save(store);
  setDemoSession({ email, name: accountName(email), role: "user" });
}

/** "Delete my account": signing in now opens the restore screen, not the dashboard. */
export function markAccountDeleted(email: string) {
  const store = load();
  const key = normalize(email);
  if (!store.deleted.includes(key)) store.deleted.push(key);
  save(store);
}

/** "Restore account": active again. The user still has to sign in. */
export function restoreAccount(email: string) {
  const store = load();
  const key = normalize(email);
  store.deleted = store.deleted.filter((deleted) => deleted !== key);
  if (!store.restored.includes(key)) store.restored.push(key);
  save(store);
}

/** "Reset password": the new password works from now on (known accounts only). */
export function setPassword(email: string, password: string) {
  const store = load();
  if (!findAccount(store, email)) return;
  const key = normalize(email);
  store.passwords[key] = password;
  delete store.fails[key];
  delete store.lockedUntil[key];
  save(store);
}

/** After the MFA setup: next sign-in asks for the code instead. */
export function markMfaReady(email: string) {
  const store = load();
  const key = normalize(email);
  if (!store.mfaReady.includes(key)) store.mfaReady.push(key);
  save(store);
}

/** Signs in: the route guard and the sidebars read this cookie. */
export function setDemoSession(session: {
  email: string;
  name: string;
  role: DemoRole;
}) {
  const value = encodeURIComponent(
    JSON.stringify({ ...session, email: normalize(session.email) }),
  );
  document.cookie = `${DEMO_SESSION_COOKIE}=${value}; path=/; SameSite=Lax`;
}
