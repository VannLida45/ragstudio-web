// Server only: loads the account page data.
// A signed-in user's profile comes from the account API (GET /api/account/me).
// Sessions, password, MFA and linked accounts come from Keycloak.
// The "What will be deleted" card adds up my chatbots and their document summaries.
// Demo mode and signed-out visits use mock data for everything.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth, getSignedInUser } from "@/auth";
import { UI_LANGUAGES, avatarUrl } from "@/constants/account";
import {
  ACCOUNT_DELETED_COOKIE,
  ACCOUNT_URL,
  ADMIN_ROLE,
  DELETE_ACCOUNT_URL,
  RETURN_TO_PARAM,
  SESSION_EXPIRED_URL,
} from "@/constants/auth";
import { toAccountProfile, toWorkspaceSummary } from "@/features/account/map-account";
import { toAccountSessions, type SessionText } from "@/features/account/map-sessions";
import { MOCK_ACCOUNT, MOCK_ADMIN } from "@/features/account/mocks";
import { ADMIN_SECURITY_HREF, USER_SESSIONS_HREF } from "@/features/account/tabs";
import type {
  AccountData,
  AccountRole,
  AccountSession,
  LinkedAccount,
  LinkedProvider,
  SecurityInfo,
  WorkspaceSummary,
} from "@/features/account/types";
import { isAuthDemo, readDemoSession } from "@/features/auth-demo/config";
import { intlLocale } from "@/i18n/locales";
import { getLocale, getTranslations } from "@/i18n/server";
import { ApiError } from "@/lib/api";
import { getMyAccount, logAccountError } from "@/services/account.service";
import {
  getDocumentSummaryByChatbot,
  getMyQuota,
} from "@/services/analytics.service";
import { getMyChatbots } from "@/services/chatbot.service";
import {
  getMyCredentials,
  getMyKeycloakEmail,
  getMyLinkDates,
  getMyLinkedAccounts,
  getMySessions,
} from "@/services/keycloak.service";

const LANGUAGE_CODES = UI_LANGUAGES.map((language) => language.value);

/**
 * @param page which page asks: the user account pages or the admin security page.
 * Used for the mock data, and to come back to the right page after signing in again.
 */
export async function getAccountData(page: AccountRole): Promise<AccountData> {
  const user = await getSessionUser();
  const mock = mockAccountData(page, user);
  if (!user || isAuthDemo) return mock;

  const [account, security, linkedAccounts, keycloakEmail] = await Promise.all([
    loadMyAccount(page),
    loadSecurityInfo(page),
    loadLinkedAccounts(false),
    loadKeycloakEmail(),
  ]);

  // Null when the account call failed. The password, sessions and linked
  // accounts come from Keycloak, so those pages still work; only `profile`
  // is missing, and it keeps the name and email of the sign-in session.
  if (!account) {
    return {
      ...mock,
      loadFailed: true,
      security,
      linkedAccounts: linkedAccounts ?? [],
    };
  }

  return {
    ...mock,
    security,
    // Null when Keycloak could not be read: no sign-in method is listed then.
    linkedAccounts: linkedAccounts ?? [],
    profile: toAccountProfile(account, {
      sessionName: user.name,
      photoUrl: avatarUrl(account.avatarKey),
      role: roleOf([account.role]),
      languages: LANGUAGE_CODES,
      currentLanguage: await getLocale(),
      keycloakEmail: keycloakEmail?.email ?? null,
      emailVerified: keycloakEmail?.emailVerified ?? false,
    }),
  };
}

/** MOCK: the parts with no endpoint yet. Demo mode and signed-out visits use all of it. */
function mockAccountData(
  page: AccountRole,
  user: Awaited<ReturnType<typeof getSessionUser>>,
): AccountData {
  const mock = page === "admin" ? MOCK_ADMIN : MOCK_ACCOUNT.profile;
  return {
    ...MOCK_ACCOUNT,
    profile: {
      ...MOCK_ACCOUNT.profile,
      name: user?.name || mock.name,
      email: user?.email || mock.email,
      photoUrl: user?.image ?? MOCK_ACCOUNT.profile.photoUrl,
      role: user ? roleOf(user.roles) : page,
    },
    security:
      page === "admin"
        ? {
            ...MOCK_ACCOUNT.security,
            passwordChangedAt: MOCK_ADMIN.passwordChangedAt,
          }
        : MOCK_ACCOUNT.security,
  };
}

/**
 * The account, or null when the API could not be read.
 *
 * On 401 (the token expired), asks the person to sign in again. It does not go
 * straight to sign in: Keycloak would sign them in silently, and if the API
 * still said 401 the browser would loop.
 *
 * Any other API error returns null instead of throwing: the API being down is
 * a failure the screen can show itself, and throwing here would replace the
 * whole page with the 500 screen.
 */
async function loadMyAccount(page: AccountRole) {
  try {
    return await getMyAccount();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      const back = page === "admin" ? ADMIN_SECURITY_HREF : ACCOUNT_URL;
      redirect(`${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(back)}`);
    }
    return null;
  }
}

/** The fixed words of a session row ("Active now", "Chrome on Windows"), in the UI language. */
async function getSessionText(): Promise<SessionText> {
  const [t, locale] = await Promise.all([
    getTranslations("account.sessions"),
    getLocale(),
  ]);
  return {
    locale: intlLocale(locale),
    activeNow: t("time.activeNow"),
    justNow: t("time.justNow"),
    minutesAgo: (minutes) => t("time.minutesAgo", { minutes }),
    hoursAgo: (hours) => t("time.hoursAgo", { hours }),
    browserOn: (browser, os) => t("name.browserOn", { browser, os }),
    browser: t("name.browser"),
    computer: t("name.computer"),
    phoneOrTablet: t("name.phoneOrTablet"),
  };
}

/**
 * "Active sessions" rows from Keycloak, for the user Sessions page and the
 * admin Security page. Null when Keycloak could not be reached, so the card
 * can show an error. On 401, asks to sign in again.
 * Demo mode and signed-out visits keep the mock rows.
 */
export async function getMySessionRows(
  page: AccountRole,
): Promise<AccountSession[] | null> {
  const user = await getSessionUser();
  if (!user || isAuthDemo) return MOCK_ACCOUNT.sessions;
  try {
    const [devices, text] = await Promise.all([getMySessions(), getSessionText()]);
    return toAccountSessions(devices, Date.now(), text);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      const back = page === "admin" ? ADMIN_SECURITY_HREF : USER_SESSIONS_HREF;
      redirect(`${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(back)}`);
    }
    return null;
  }
}

/**
 * "What will be deleted" card: my chatbots, all their documents, storage,
 * index size and messages. Null when the chatbot list failed to load, so the
 * card shows "—". On 401, asks to sign in again.
 * Demo mode and signed-out visits keep the mock numbers.
 */
export async function getWorkspaceSummary(): Promise<WorkspaceSummary | null> {
  const user = await getSessionUser();
  if (!user || isAuthDemo) return MOCK_ACCOUNT.workspace;
  try {
    const chatbots = await getMyChatbots();
    const ids = chatbots.map((bot) => bot.id);
    const [summaries, quota] = await Promise.all([
      getDocumentSummaryByChatbot(ids),
      getMyQuota(),
    ]);
    return toWorkspaceSummary(
      chatbots,
      ids.map((id) => summaries.get(id) ?? null),
      quota?.storageUsedBytes ?? null,
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      redirect(`${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(DELETE_ACCOUNT_URL)}`);
    }
    return null;
  }
}

/** "2026-11-06" from Keycloak's milliseconds, or null. */
function toIsoDate(ms: number | undefined) {
  return ms ? new Date(ms).toISOString().slice(0, 10) : null;
}

/**
 * Password and authenticator app (MFA) from Keycloak: whether each is set,
 * and when. Google and GitHub sign-ups have no password until they use
 * "Set password". When Keycloak cannot be read, the card keeps
 * "Change password" and hides the dates instead of showing made-up ones.
 * On 401, asks to sign in again.
 */
async function loadSecurityInfo(page: AccountRole): Promise<SecurityInfo> {
  try {
    const credentials = await getMyCredentials();
    const first = (type: string) =>
      credentials.find((item) => item.type === type)?.userCredentialMetadatas?.[0]
        ?.credential;
    const password = first("password");
    const otp = first("otp");
    return {
      hasPassword: Boolean(password),
      passwordChangedAt: toIsoDate(password?.createdDate),
      mfaEnabled: Boolean(otp),
      mfaAddedAt: toIsoDate(otp?.createdDate),
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      const back = page === "admin" ? ADMIN_SECURITY_HREF : ACCOUNT_URL;
      redirect(`${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(back)}`);
    }
    return { hasPassword: true, passwordChangedAt: null, mfaEnabled: false, mfaAddedAt: null };
  }
}

const LINKED_PROVIDERS: LinkedProvider[] = ["google", "github"];

/**
 * Google and GitHub rows from Keycloak. `withDates` also reads when each was
 * linked (Keycloak events), which only the Linked accounts page shows.
 * Null when Keycloak could not be read.
 */
/** My email and whether it is verified, from Keycloak. Null when Keycloak could not be read. */
async function loadKeycloakEmail() {
  try {
    return await getMyKeycloakEmail();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return null;
  }
}

async function loadLinkedAccounts(withDates: boolean): Promise<LinkedAccount[] | null> {
  try {
    const [linked, dates] = await Promise.all([
      getMyLinkedAccounts(),
      withDates ? getMyLinkDates() : Promise.resolve({} as Record<string, number>),
    ]);
    return LINKED_PROVIDERS.map((provider) => {
      const item = linked.find((row) => row.providerAlias === provider);
      return {
        provider,
        email: item?.connected ? (item.linkedUsername ?? null) : null,
        connected: Boolean(item?.connected),
        connectedAt: item?.connected ? toIsoDate(dates[provider]) : null,
      };
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return null;
  }
}

/**
 * Linked accounts page: rows with the date each was linked. Null when
 * Keycloak could not be read. Demo mode and signed-out visits keep the mock.
 */
export async function getLinkedAccountRows(): Promise<LinkedAccount[] | null> {
  const user = await getSessionUser();
  if (!user || isAuthDemo) return MOCK_ACCOUNT.linkedAccounts;
  return loadLinkedAccounts(true);
}

/**
 * Name and email for the admin sidebar, from the account API.
 * The sidebar is on every admin page, so when the API fails it keeps the
 * Keycloak session values instead of breaking the page. Demo mode has no
 * real token, so it uses the session only.
 */
export async function getSidebarUser() {
  const user = await getSignedInUser();
  if (!user || isAuthDemo) return user;
  try {
    const account = await getMyAccount();
    return {
      ...user,
      name: account.fullName || user.name,
      email: account.email || user.email,
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return user;
  }
}

/** Email and deletion date from the cookie set by /auth/account-deleted, or null. */
export function readDeletedAccount(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
): { email: string; deleteOn: string } | null {
  const raw = cookieStore.get(ACCOUNT_DELETED_COOKIE)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { email?: unknown; deleteOn?: unknown };
    if (typeof value.email !== "string" || typeof value.deleteOn !== "string") return null;
    if (Number.isNaN(new Date(value.deleteOn).getTime())) return null;
    return { email: value.email, deleteOn: value.deleteOn };
  } catch {
    return null;
  }
}

/** Role of the signed-in person, or null when nobody is signed in. */
export async function getSessionRole(): Promise<AccountRole | null> {
  const user = await getSessionUser();
  return user ? roleOf(user.roles) : null;
}

// Keycloak sends roles in upper case (ADMIN), so compare without case.
function roleOf(roles: string[]): AccountRole {
  return roles.some((r) => r.toUpperCase() === ADMIN_ROLE) ? "admin" : "user";
}

async function getSessionUser() {
  // demo mode (default, AUTH_UI not "keycloak"): the demo account signed in on the demo screens
  if (isAuthDemo) {
    const demo = readDemoSession(await cookies());
    if (!demo) return null;
    const roles = [demo.role === "admin" ? ADMIN_ROLE : "USER"];
    return { name: demo.name, email: demo.email, image: undefined, roles };
  }
  try {
    const session = await auth();
    return session?.user ?? null;
  } catch {
    // Auth.js is not set up on this machine (no .env.local): use mock data.
    return null;
  }
}

/**
 * What the sidebar shows from my RAGStudio account: the name saved on the
 * Profile tab (the sign-in session keeps the name from sign-in time) and the
 * uploaded photo (null: initials). `undefined` in demo mode and when signed
 * out, so the sidebar keeps the session. Never fails the page: when the API
 * fails, the session name stays and initials show (never the Google photo).
 */
export async function getMySidebarAccount(): Promise<
  { name?: string; photoUrl: string | null } | undefined
> {
  if (isAuthDemo || !(await getSessionUser())) return undefined;
  try {
    const account = await getMyAccount();
    return { name: account.fullName, photoUrl: avatarUrl(account.avatarKey) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    logAccountError("sidebar", error);
    return { photoUrl: null };
  }
}
