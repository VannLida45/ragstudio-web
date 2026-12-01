// Shapes of the data shown on the admin "Users" pages.

import type { ChatbotStatus } from "@/constants/chatbot";
import type { SignUpMethod, UserStatus } from "@/constants/users";

export type UserQuota = {
  chatbots: number;
  storageGb: number;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  signUp: SignUpMethod;
  status: UserStatus;
  chatbots: number;
  storageGb: number;
  messagesThisMonth: number;
  /** ISO time, or null when the user never signed in. */
  lastLogin: string | null;
  created: string; // day, e.g. "2026-03-12"
  quota: UserQuota;
};

export type UserChatbot = {
  id: string;
  name: string;
  channels: string[];
  messagesThisMonth: number;
  status: ChatbotStatus;
};

export type UserSession = {
  id: string;
  device: string;
  location: string;
  /** "Active now", "2 h ago", ... */
  lastSeen: string;
};

export type AdminUserDetail = {
  user: AdminUser;
  chatbots: UserChatbot[];
  sessions: UserSession[];
};

export type UsersSummary = {
  total: number;
  active: number;
  unverified: number;
  suspended: number;
};

// API shapes (account, chatbot and analytics Swagger) ---------------------------
// The types above are the mock shapes. Only the Moderation mock store still uses them.

/** QuotaResponse. Storage is in bytes. */
export type ApiUserQuota = {
  maxBots: number;
  botCount: number;
  maxStorageBytes: number;
  storageUsedBytes: number;
};

/** One row of GET /api/admin/users, and GET /api/admin/users/{userId}. */
export type ApiAdminUser = {
  userId: string;
  email: string;
  fullName: string | null;
  /** Changes with every photo upload. Null when the user has no photo (initials are shown). */
  avatarKey: string | null;
  role: string;
  signupMethod: SignUpMethod;
  status: UserStatus;
  quota: ApiUserQuota;
  suspendedReason: string | null;
  suspendedAt: string | null;
  deletionRequestedAt: string | null;
  /** UTC. Null when the user never signed in. */
  lastLoginAt: string | null;
  createdAt: string;
};

export type ApiAdminUserPage = {
  items: ApiAdminUser[];
  page: number;
  size: number;
  totalItems: number;
};

/** Query sent to GET /api/admin/users. Empty fields are not sent. */
export type UsersQuery = {
  status?: UserStatus;
  signupMethod?: SignUpMethod;
  overQuota?: boolean;
  /** UTC date-time. Users who never signed in match too. */
  lastLoginBefore?: string;
  /** Starts at 0. */
  page: number;
  size: number;
};

/** One page of the users table, with each user's messages this month (null when that call failed). */
export type UsersPageData = {
  users: ApiAdminUser[];
  totalItems: number;
  messages: Record<string, number> | null;
};

export type UsersSummaryCounts = {
  total: number | null;
  active: number | null;
  unverified: number | null;
  suspended: number | null;
};

/** One row of GET /api/admin/users/{userId}/sessions. Keycloak gives no device or location. */
export type ApiUserSession = {
  sessionId: string;
  ipAddress: string;
  startedAt: string;
  lastSeenAt: string;
  clients: string[];
};

/** The fields of a row of GET /api/admin/chatbots that the user detail uses. */
export type ApiOwnerChatbot = {
  id: string;
  name: string;
  status: ChatbotStatus;
  channels: ("PUBLIC_LINK" | "WIDGET" | "TELEGRAM")[];
};

export type ApiOwnerChatbotPage = {
  items: ApiOwnerChatbot[];
  totalItems: number;
};

/** GET /api/admin/analytics/users. */
export type ApiUsersUsage = {
  from: string;
  to: string;
  users: { userId: string; messages: number; tokens: number }[];
};

/** GET /api/admin/analytics/chatbots. */
export type ApiChatbotsUsage = {
  from: string;
  to: string;
  chatbots: { chatbotId: string; messages: number }[];
};

/** GET /api/admin/settings/default-quota: each setting with its default. */
export type ApiDefaultQuota = {
  bots: { defaultValue: number };
  storageBytes: { defaultValue: number };
};

/** Everything the user detail page shows. Null parts could not be loaded. */
export type UserDetailData = {
  user: ApiAdminUser;
  sessions: ApiUserSession[] | null;
  chatbots: ApiOwnerChatbot[] | null;
  /** Messages this month (UTC) by chatbot id. */
  chatbotMessages: Record<string, number> | null;
  messagesThisMonth: number | null;
  defaultQuota: ApiDefaultQuota | null;
};
