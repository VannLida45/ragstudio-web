// MOCK DATA. A signed-in user's profile comes from the account API (see session.ts).
// Security, sessions, linked accounts and workspace stay here until they have an endpoint.
// Demo mode and signed-out visits use all of it.
import type { AccountData } from "@/features/account/types";

export const MOCK_ACCOUNT: AccountData = {
  loadFailed: false,
  profile: {
    name: "Chann Sreypich",
    email: "channsreypich@gmail.com",
    emailVerified: true,
    pendingEmail: "sreypich.chann@outlook.com",
    role: "user",
    photoUrl: null,
    language: "en",
    timezone: "Asia/Phnom_Penh",
    memberSince: "2026-09-02",
    status: "ACTIVE",
    deletionRequestedAt: null,
    chatbots: { used: 4, limit: 5 },
  },
  security: {
    hasPassword: true,
    passwordChangedAt: "2026-09-28",
    mfaEnabled: true,
    mfaAddedAt: "2026-10-09",
  },
  sessions: [
    {
      id: "s1",
      name: "Chrome on macOS",
      device: "MacBook Pro",
      kind: "desktop",
      location: "Phnom Penh, KH",
      ip: "103.197.104.12",
      lastActive: "Active now",
      current: true,
    },
    {
      id: "s2",
      name: "RAGStudio app on iOS",
      device: "iPhone 15",
      kind: "mobile",
      location: "Phnom Penh, KH",
      ip: "103.197.104.12",
      lastActive: "12 min ago",
      current: false,
    },
    {
      id: "s3",
      name: "Safari on macOS",
      device: "iMac",
      kind: "desktop",
      location: "Siem Reap, KH",
      ip: "36.37.210.4",
      lastActive: "Yesterday, 21:04",
      current: false,
    },
    {
      id: "s4",
      name: "Edge on Windows",
      device: "Office PC",
      kind: "desktop",
      location: "Seoul, KR",
      ip: "211.36.142.9",
      lastActive: "Oct 3, 2026",
      current: false,
    },
  ],
  linkedAccounts: [
    {
      provider: "google",
      connected: true,
      email: "channsreypich@gmail.com",
      connectedAt: "2026-09-02",
    },
    { provider: "github", connected: false, email: null, connectedAt: null },
  ],
  workspace: {
    chatbots: 4,
    liveChatbots: 3,
    documents: 63,
    storageBytes: 1.2 * 1024 ** 3,
    indexSizeBytes: 18.4 * 1024 ** 2,
    messages: 12480,
  },
};

/** MOCK: admin shown on /admin/security when nobody is signed in (same as the admin sidebar mock). */
export const MOCK_ADMIN = {
  name: "Sophea Chan",
  email: "sophea@ragstudio.io",
  passwordChangedAt: "2026-08-14",
};
