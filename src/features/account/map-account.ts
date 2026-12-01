// Turns the account API response into what the account screens show.
import type { UiLanguage } from "@/constants/account";
import type {
  AccountProfile,
  AccountResponse,
  AccountRole,
  UpdateAccountRequest,
  WorkspaceSummary,
} from "@/features/account/types";

type MapOptions = {
  /** From the Keycloak session, used when the API has no name. */
  sessionName?: string | null;
  /**
   * My uploaded photo's address, from avatarKey (see avatarUrl in constants).
   * Never the Google or GitHub picture, so Remove really removes it.
   */
  photoUrl?: string | null;
  role: AccountRole;
  /** Language codes the screen can show. The first one is the default. */
  languages: readonly UiLanguage[];
  /**
   * The UI language on screen now. Used when the account has no language
   * saved yet, so the picker shows what the user really sees.
   */
  currentLanguage?: string;
  /** From Keycloak. Left out or false: no "Verified" pill. */
  emailVerified?: boolean;
  /**
   * My email in Keycloak. The email is changed there, so it wins over the
   * account API's copy, which may still be the old one.
   */
  keycloakEmail?: string | null;
};

/** "en-US" → "en". A language the screen cannot show becomes the default. */
function toUiLanguage(value: string | null | undefined, languages: readonly UiLanguage[]) {
  const code = value?.split("-")[0];
  return languages.find((language) => language === code) ?? languages[0];
}

type ProfileForm = { name: string; language: UiLanguage; timezone: string };

/** The PATCH body: only what changed, because the API leaves other fields as they are. */
export function changedProfileFields(
  saved: ProfileForm,
  next: ProfileForm,
): UpdateAccountRequest {
  const changes: UpdateAccountRequest = {};
  if (next.name !== saved.name) changes.fullName = next.name;
  if (next.language !== saved.language) changes.language = next.language;
  if (next.timezone !== saved.timezone) changes.timezone = next.timezone;
  return changes;
}

export function toAccountProfile(
  account: AccountResponse,
  {
    sessionName,
    photoUrl = null,
    role,
    languages,
    currentLanguage,
    emailVerified = false,
    keycloakEmail,
  }: MapOptions,
): AccountProfile {
  return {
    name: account.fullName || sessionName || "",
    email: keycloakEmail || account.email,
    // From Keycloak. False when it could not be read, so no pill shows.
    emailVerified,
    // Keycloak does not keep a waiting email change we can read, so the
    // screen shows none.
    pendingEmail: null,
    role,
    photoUrl,
    language: toUiLanguage(account.language || currentLanguage, languages),
    timezone: account.timezone ?? "",
    memberSince: account.createdAt.slice(0, 10),
    status: account.status,
    deletionRequestedAt: account.deletionRequestedAt ?? null,
    chatbots: {
      used: account.quota?.botCount ?? 0,
      limit: account.quota?.maxBots ?? 0,
    },
  };
}

/**
 * "What will be deleted" card. There is no endpoint for the whole workspace,
 * so it adds up my chatbots and the document summary of each one.
 * A chatbot whose summary failed makes the document and index totals null,
 * because a total missing a chatbot would be wrong.
 */
export function toWorkspaceSummary(
  chatbots: { status: string; messageCount: number }[],
  summaries: ({ documentCount: number; indexSize: number } | null)[],
  storageUsedBytes: number | null,
): WorkspaceSummary {
  const complete = summaries.every((summary) => summary !== null);
  const sum = (pick: (s: { documentCount: number; indexSize: number }) => number) =>
    complete
      ? summaries.reduce((total, summary) => total + (summary ? pick(summary) : 0), 0)
      : null;
  return {
    chatbots: chatbots.length,
    liveChatbots: chatbots.filter((bot) => bot.status === "ACTIVE").length,
    documents: sum((summary) => summary.documentCount),
    storageBytes: storageUsedBytes,
    indexSizeBytes: sum((summary) => summary.indexSize),
    messages: chatbots.reduce((total, bot) => total + bot.messageCount, 0),
  };
}
