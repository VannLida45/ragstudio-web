import type { UiLanguage } from "@/constants/account";

// The JSON from the account API, taken from Swagger (account-service).

export type QuotaResponse = {
  maxBots: number;
  botCount: number;
  maxStorageBytes: number;
  /** In Swagger. The analytics dashboard shows it as storage used. */
  storageUsedBytes: number;
};

export type AccountResponse = {
  userId: string;
  email: string;
  fullName: string;
  avatarKey: string | null;
  language: string;
  timezone: string;
  role: string;
  signupMethod: string;
  status: string;
  quota: QuotaResponse;
  deletionRequestedAt: string | null; // ISO date and time
  createdAt: string; // ISO date and time
};

/** Only the fields sent are changed. */
export type UpdateAccountRequest = {
  fullName?: string;
  language?: string;
  timezone?: string;
  avatarKey?: string;
};

export type AccountRole = "user" | "admin";

export type AccountProfile = {
  name: string;
  email: string;
  emailVerified: boolean;
  /** New email waiting for its link to be confirmed, or null. */
  pendingEmail: string | null;
  role: AccountRole;
  /** Photo URL, or null to show initials. */
  photoUrl: string | null;
  language: UiLanguage;
  timezone: string;
  memberSince: string; // ISO date
  status: string;
  /** ISO date and time of the delete request, or null. */
  deletionRequestedAt: string | null;
  chatbots: { used: number; limit: number };
};

export type SecurityInfo = {
  hasPassword: boolean;
  /** ISO date. Null when there is no password, or Keycloak could not be read. */
  passwordChangedAt: string | null;
  mfaEnabled: boolean;
  mfaAddedAt: string | null; // ISO date
};

export type DeviceKind = "desktop" | "mobile";

export type AccountSession = {
  id: string;
  /** e.g. "Chrome on macOS" */
  name: string;
  /** e.g. "MacBook Pro" */
  device: string;
  kind: DeviceKind;
  location: string;
  ip: string;
  /** Already formatted, e.g. "12 min ago". */
  lastActive: string;
  current: boolean;
};

// From the Keycloak Account API: GET {issuer}/account/sessions/devices

export type KeycloakSession = {
  id: string;
  ipAddress: string;
  /** Seconds since 1970. */
  started: number;
  /** Seconds since 1970. */
  lastAccess: number;
  /** e.g. "Chrome/131.0.0" */
  browser: string;
  current?: boolean;
};

/**
 * One credential type from Keycloak's Account API (GET /account/credentials),
 * only the fields we read. `createdDate` is in milliseconds.
 */
export type KeycloakCredentialType = {
  /** "password", "otp", ... */
  type: string;
  userCredentialMetadatas?: {
    credential: { id: string; type: string; createdDate?: number };
  }[];
};

export type KeycloakDevice = {
  id: string;
  /** e.g. "Mac OS X" */
  os: string;
  osVersion: string;
  /** e.g. "Mac", or "Other" when Keycloak can't tell. */
  device: string;
  mobile?: boolean;
  sessions: KeycloakSession[];
};

export type LinkedProvider ="google" | "github";

/** One identity provider from Keycloak's Account API (GET /account/linked-accounts). */
export type KeycloakLinkedAccount = {
  /** "google", "github": the same as LinkedProvider for ours. */
  providerAlias: string;
  connected: boolean;
  /** Username at Google or GitHub (usually the email). Only when connected. */
  linkedUsername?: string;
};

/** One event from the Keycloak Admin API (GET /admin/realms/{realm}/events). */
export type KeycloakEvent = {
  /** Milliseconds. */
  time: number;
  type: string;
  details?: { identity_provider?: string };
};

export type LinkedAccount = {
  provider: LinkedProvider;
  connected: boolean;
  /** Email or username of the social account, when connected. */
  email: string | null;
  /** ISO date. Null when not connected, or linked before Keycloak saved events. */
  connectedAt: string | null;
};

/** "What will be deleted" card on the Delete account page. */
export type WorkspaceSummary = {
  chatbots: number;
  /** Chatbots with status ACTIVE. */
  liveChatbots: number;
  /** Every document of every chatbot, in any status. Null when a summary failed to load. */
  documents: number | null;
  /** Storage used, from the account quota. Null when it failed to load. */
  storageBytes: number | null;
  /** Index size of all chatbots added up. Null when a summary failed to load. */
  indexSizeBytes: number | null;
  /** Chat messages of all chatbots added up. */
  messages: number;
};

export type AccountData = {
  /**
   * True when the account call failed (not a 401), so `profile` only holds
   * what the sign-in session knows. A page that needs the real profile shows
   * AccountLoadError instead of its own content.
   */
  loadFailed: boolean;
  profile: AccountProfile;
  security: SecurityInfo;
  sessions: AccountSession[];
  linkedAccounts: LinkedAccount[];
  workspace: WorkspaceSummary;
};
