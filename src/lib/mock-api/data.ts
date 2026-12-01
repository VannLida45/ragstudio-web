// MOCK DATA for the whole backend, used only when API_MOCK=on (see lib/api.ts).
// Server only. Everything lives in memory: a restart of `npm run dev` brings
// back the data below, and saves made on screen are kept until then.

import type { AccountResponse } from "@/features/account/types";
import type { AuditEntry } from "@/features/audit-log/types";
import type {
  ChatbotChannels,
  ChatbotDetail,
  StarterQuestion,
} from "@/features/chatbots/types";
import type { CrawlJob, DocumentResponse } from "@/features/knowledge-base/types";
import type { AdminModelResponse } from "@/features/models/types";
import type { ApiReport } from "@/features/moderation/types";
import type { ApiAdminUser } from "@/features/users/types";
import type { ApiAppeal } from "@/types/appeal";

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

/** An ISO date and time `days` before now. */
export function daysAgo(days: number, hours = 0) {
  return new Date(Date.now() - (days * 24 + hours) * 3_600_000).toISOString();
}

// People ----------------------------------------------------------------------

/** The demo user (user@ragstudio.demo): owns the first four chatbots. */
export const ME_ID = "6f1c2a10-0000-4000-8000-000000000001";
/** The demo admin (admin@ragstudio.demo): makes the decisions in the audit log and appeals. */
export const ADMIN_ID = "6f1c2a10-0000-4000-8000-000000000002";

function user(
  id: string,
  fullName: string | null,
  email: string,
  extra: Partial<ApiAdminUser> = {},
): ApiAdminUser {
  return {
    userId: id,
    email,
    fullName,
    avatarKey: null,
    role: "USER",
    signupMethod: "EMAIL",
    status: "ACTIVE",
    quota: { maxBots: 5, botCount: 0, maxStorageBytes: 5 * GB, storageUsedBytes: 0 },
    suspendedReason: null,
    suspendedAt: null,
    deletionRequestedAt: null,
    lastLoginAt: daysAgo(1),
    createdAt: daysAgo(90),
    ...extra,
  };
}

function seedUsers(): ApiAdminUser[] {
  return [
    user(ME_ID, "Demo User", "user@ragstudio.demo", {
      signupMethod: "GOOGLE",
      lastLoginAt: daysAgo(0, 1),
      createdAt: daysAgo(120),
    }),
    user(ADMIN_ID, "Demo Admin", "admin@ragstudio.demo", { role: "ADMIN" }),
    user("6f1c2a10-0000-4000-8000-000000000003", "Sok Dara", "sok.dara@example.com", {
      signupMethod: "GITHUB",
      lastLoginAt: daysAgo(3),
    }),
    user("6f1c2a10-0000-4000-8000-000000000004", "Kim Minji", "minji.kim@example.com", {
      lastLoginAt: daysAgo(12),
    }),
    user("6f1c2a10-0000-4000-8000-000000000005", "Lim Vanna", "vanna.lim@example.com", {
      status: "SUSPENDED",
      suspendedReason: "Spam chatbot reported many times.",
      suspendedAt: daysAgo(6),
      lastLoginAt: daysAgo(8),
    }),
    user("6f1c2a10-0000-4000-8000-000000000006", null, "new.user@example.com", {
      status: "UNVERIFIED",
      lastLoginAt: null,
      createdAt: daysAgo(2),
    }),
  ];
}

// Models ----------------------------------------------------------------------

function model(
  id: string,
  name: string,
  modelKey: string,
  type: "CHAT" | "EMBEDDING",
  extra: Partial<AdminModelResponse> = {},
): AdminModelResponse {
  return {
    id,
    name,
    modelKey,
    type,
    dimensions: type === "EMBEDDING" ? 768 : null,
    contextWindow: type === "EMBEDDING" ? 8192 : 32768,
    enabled: true,
    defaultChat: false,
    defaultEmbedding: false,
    systemFallback: false,
    ...extra,
  };
}

export const CHAT_MODEL_ID = "a0000000-0000-4000-8000-000000000001";
export const EMBEDDING_MODEL_ID = "a0000000-0000-4000-8000-000000000011";

function seedModels(): AdminModelResponse[] {
  return [
    model(CHAT_MODEL_ID, "Llama 3.1 8B", "llama3.1:8b", "CHAT", { defaultChat: true }),
    model("a0000000-0000-4000-8000-000000000002", "Qwen 2.5 7B", "qwen2.5:7b", "CHAT", {
      systemFallback: true,
    }),
    model("a0000000-0000-4000-8000-000000000003", "Gemma 2 9B", "gemma2:9b", "CHAT", {
      enabled: false,
    }),
    model(EMBEDDING_MODEL_ID, "Nomic Embed Text", "nomic-embed-text", "EMBEDDING", {
      defaultEmbedding: true,
    }),
    model("a0000000-0000-4000-8000-000000000012", "BGE M3", "bge-m3", "EMBEDDING", {
      dimensions: 1024,
    }),
  ];
}

// Chatbots --------------------------------------------------------------------

/** One chatbot with everything the mock needs to answer about it. */
export type MockChatbot = {
  ownerId: string;
  detail: ChatbotDetail;
  starters: StarterQuestion[];
  channels: ChatbotChannels;
  documents: DocumentResponse[];
  /** How busy the chatbot is in the analytics numbers, 0 to 1. */
  activity: number;
};

export function defaultConfig(
  chatModelId = CHAT_MODEL_ID,
  embeddingModelId = EMBEDDING_MODEL_ID,
): ChatbotDetail["config"] {
  return {
    chatModelId,
    embeddingModelId,
    onSystemFallback: false,
    systemInstructions:
      "Answer only from the documents. If the answer is not there, say so.",
    tone: "FRIENDLY",
    customTone: "",
    answerLength: "CONCISE",
    formatting: "RICH_TEXT",
    language: "AUTO",
    temperature: 0.3,
    maxResponseTokens: 1024,
    topK: 5,
    searchMode: "HYBRID",
    maxContextTokens: 4096,
    chunkSize: 512,
    chunkOverlap: 64,
    sourceVisibility: "NAME_ONLY",
    activeIndexVersion: 1,
    reindexStatus: "IDLE",
  };
}

function doc(
  id: string,
  name: string,
  type: DocumentResponse["type"],
  sizeBytes: number | null,
  ageDays: number,
  extra: Partial<DocumentResponse> = {},
): DocumentResponse {
  return {
    id,
    name,
    type,
    sourceUrl: null,
    sizeBytes,
    status: "READY",
    failedReason: null,
    chunkCount: Math.max(4, Math.round((sizeBytes ?? 40_000) / 2_000)),
    createdAt: daysAgo(ageDays),
    updatedAt: daysAgo(ageDays),
    ...extra,
  };
}

function bot(input: {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  status: ChatbotDetail["status"];
  ageDays: number;
  activity: number;
  starters: string[];
  documents: DocumentResponse[];
  channels?: ChatbotChannels;
  detail?: Partial<ChatbotDetail>;
}): MockChatbot {
  const ready = input.documents.filter((d) => d.status === "READY").length;
  return {
    ownerId: input.ownerId,
    activity: input.activity,
    documents: input.documents,
    channels: input.channels ?? {},
    starters: input.starters.map((text, position) => ({
      id: `${input.id.slice(0, 30)}${String(position).padStart(6, "0")}`,
      text,
      position,
    })),
    detail: {
      id: input.id,
      name: input.name,
      description: input.description,
      status: input.status,
      ownerOffline: false,
      messageCount: 0,
      readyDocumentCount: ready,
      disabledReason: null,
      disabledAt: null,
      disabledBy: null,
      disabledByName: null,
      publishedAt: input.status === "ACTIVE" || input.status === "PAUSED"
        ? daysAgo(input.ageDays - 2)
        : null,
      createdAt: daysAgo(input.ageDays),
      updatedAt: daysAgo(1),
      config: defaultConfig(),
      starterQuestions: input.starters,
      ...input.detail,
    },
  };
}

function link(token: string, enabled = true): ChatbotChannels["publicLink"] {
  return {
    channelId: crypto.randomUUID(),
    enabled,
    token,
    url: `http://localhost:3000/c/${token}`,
    expiresAt: null,
    createdAt: daysAgo(20),
  };
}

function widget(token: string, enabled = true): ChatbotChannels["widget"] {
  return {
    channelId: crypto.randomUUID(),
    enabled,
    token,
    allowedDomains: ["example.com", "localhost:3000"],
    snippet: `<script src="https://cdn.ragstudio.dev/widget.js" data-key="${token}" async></script>`,
  };
}

function seedChatbots(): MockChatbot[] {
  return [
    bot({
      id: "b0000000-0000-4000-8000-000000000001",
      ownerId: ME_ID,
      name: "HR Policy Assistant",
      description: "Answers staff questions about leave, benefits and office rules.",
      status: "ACTIVE",
      ageDays: 60,
      activity: 1,
      starters: [
        "How many days of annual leave do I get?",
        "How do I claim travel expenses?",
        "What is the work from home policy?",
      ],
      documents: [
        doc("d0000000-0000-4000-8000-000000000001", "Employee Handbook 2026.pdf", "PDF", 2.4 * MB, 55),
        doc("d0000000-0000-4000-8000-000000000002", "Leave Policy.docx", "DOCX", 180_000, 50),
        doc("d0000000-0000-4000-8000-000000000003", "Benefits Table.xlsx", "XLSX", 64_000, 40),
        doc("d0000000-0000-4000-8000-000000000004", "hr.example.com/faq", "WEB", null, 30, {
          sourceUrl: "https://hr.example.com/faq",
        }),
        doc("d0000000-0000-4000-8000-000000000005", "Old Policy Scan.pdf", "PDF", 6.1 * MB, 10, {
          status: "FAILED",
          failedReason: "The PDF has no text. It may be a scanned image.",
          chunkCount: 0,
        }),
      ],
      channels: {
        publicLink: link("hr-assistant-demo"),
        widget: widget("wk_hr_assistant_demo"),
      },
    }),
    bot({
      id: "b0000000-0000-4000-8000-000000000002",
      ownerId: ME_ID,
      name: "Product FAQ Bot",
      description: "Helps customers with setup, pricing and returns.",
      status: "PAUSED",
      ageDays: 45,
      activity: 0.6,
      starters: ["How do I reset my device?", "What is your return policy?"],
      documents: [
        doc("d0000000-0000-4000-8000-000000000011", "User Manual.pdf", "PDF", 3.2 * MB, 44),
        doc("d0000000-0000-4000-8000-000000000012", "Pricing.md", "MD", 12_000, 30),
      ],
      channels: {
        publicLink: link("product-faq-demo", false),
        telegram: {
          channelId: crypto.randomUUID(),
          status: "CONNECTED",
          botUsername: "product_faq_demo_bot",
          errorReason: null,
          connectedAt: daysAgo(25),
        },
      },
    }),
    bot({
      id: "b0000000-0000-4000-8000-000000000003",
      ownerId: ME_ID,
      name: "Student Handbook",
      description: "Course rules, exam dates and campus services.",
      status: "PENDING",
      ageDays: 7,
      activity: 0.1,
      starters: ["When are the final exams?"],
      documents: [
        doc("d0000000-0000-4000-8000-000000000021", "Handbook.txt", "TXT", 96_000, 6),
      ],
    }),
    bot({
      id: "b0000000-0000-4000-8000-000000000004",
      ownerId: ME_ID,
      name: "Clinic Helpdesk",
      description: "Opening hours, bookings and clinic services.",
      status: "DISABLED",
      ageDays: 80,
      activity: 0.3,
      starters: ["What are your opening hours?"],
      documents: [
        doc("d0000000-0000-4000-8000-000000000031", "Clinic Services.pdf", "PDF", 1.1 * MB, 79),
      ],
      channels: { publicLink: link("clinic-helpdesk-demo") },
      detail: {
        disabledReason: "Answers gave medical advice that is not in the documents.",
        disabledAt: daysAgo(4),
        disabledBy: ADMIN_ID,
        disabledByName: "Demo Admin",
      },
    }),
    // Chatbots of other users, for the admin screens.
    bot({
      id: "b0000000-0000-4000-8000-000000000005",
      ownerId: "6f1c2a10-0000-4000-8000-000000000003",
      name: "Travel Guide KH",
      description: "Tips for travelling in Cambodia.",
      status: "ACTIVE",
      ageDays: 70,
      activity: 0.8,
      starters: ["Best time to visit Siem Reap?"],
      documents: [doc("d0000000-0000-4000-8000-000000000041", "Guide.pdf", "PDF", 4 * MB, 69)],
      channels: { publicLink: link("travel-guide-demo"), widget: widget("wk_travel_demo") },
    }),
    bot({
      id: "b0000000-0000-4000-8000-000000000006",
      ownerId: "6f1c2a10-0000-4000-8000-000000000004",
      name: "Korean Lessons",
      description: "Grammar and vocabulary help.",
      status: "DISABLED",
      ageDays: 50,
      activity: 0.4,
      starters: [],
      documents: [doc("d0000000-0000-4000-8000-000000000051", "Lessons.docx", "DOCX", 900_000, 49)],
      channels: { publicLink: link("korean-lessons-demo") },
      detail: {
        disabledReason: "Copied course material shared without permission.",
        disabledAt: daysAgo(3),
        disabledBy: ADMIN_ID,
        disabledByName: "Demo Admin",
      },
    }),
    bot({
      id: "b0000000-0000-4000-8000-000000000007",
      ownerId: "6f1c2a10-0000-4000-8000-000000000005",
      name: "Crypto Signals",
      description: "Market tips.",
      status: "PAUSED",
      ageDays: 30,
      activity: 0.2,
      starters: [],
      documents: [doc("d0000000-0000-4000-8000-000000000061", "Tips.md", "MD", 8_000, 29)],
      channels: { telegram: {
        channelId: crypto.randomUUID(),
        status: "CONNECTED",
        botUsername: "crypto_signals_demo_bot",
        errorReason: null,
        connectedAt: daysAgo(20),
      } },
    }),
  ];
}

// Appeals, reports, audit log -------------------------------------------------

function seedAppeals(): ApiAppeal[] {
  return [
    {
      id: "e0000000-0000-4000-8000-000000000001",
      chatbotId: "b0000000-0000-4000-8000-000000000006",
      ownerId: "6f1c2a10-0000-4000-8000-000000000004",
      message: "I wrote all the lessons myself. I can send the original files.",
      status: "PENDING",
      decisionReason: null,
      createdAt: daysAgo(2),
      decidedAt: null,
      decidedBy: null,
    },
    {
      id: "e0000000-0000-4000-8000-000000000002",
      chatbotId: "b0000000-0000-4000-8000-000000000004",
      ownerId: ME_ID,
      message: "I removed the old document. Please check again.",
      status: "REJECTED",
      decisionReason: "The same answers still appear in the Playground.",
      createdAt: daysAgo(3),
      decidedAt: daysAgo(2),
      decidedBy: ADMIN_ID,
    },
  ];
}

function report(
  id: number,
  chatbotId: string,
  type: ApiReport["type"],
  question: string,
  answer: string,
  ageDays: number,
  extra: Partial<ApiReport> = {},
): ApiReport {
  return {
    reportId: `c0000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
    chatbotId,
    messageId: crypto.randomUUID(),
    type,
    status: "OPEN",
    channelType: "PUBLIC_LINK",
    question,
    answer,
    comment: null,
    sources: [
      {
        markerNo: 1,
        documentId: "d0000000-0000-4000-8000-000000000001",
        documentName: "Employee Handbook 2026.pdf",
        snippet: "Full-time staff get 18 days of annual leave each year.",
        locationLabel: "Page 12",
        chunkId: crypto.randomUUID(),
      },
    ],
    createdAt: daysAgo(ageDays),
    resolvedAt: null,
    ...extra,
  };
}

function seedReports(): ApiReport[] {
  const hr = "b0000000-0000-4000-8000-000000000001";
  const travel = "b0000000-0000-4000-8000-000000000005";
  const crypto7 = "b0000000-0000-4000-8000-000000000007";
  return [
    report(1, hr, "INACCURATE", "How many days of sick leave do I get?",
      "You get 18 days of sick leave each year.", 1,
      { comment: "18 days is annual leave, not sick leave." }),
    report(2, hr, "UNHELPFUL", "Can I bring my dog to the office?",
      "Sorry, I couldn't find that in my knowledge base.", 3, { channelType: "WIDGET" }),
    report(3, hr, "INACCURATE", "Who approves overtime?", "Your team leader.", 9,
      { status: "RESOLVED", resolvedAt: daysAgo(8) }),
    report(4, travel, "INACCURATE", "Do I need a visa?", "No visa is needed.", 2,
      { comment: "Most visitors do need a visa." }),
    report(5, crypto7, "INACCURATE", "Which coin will go up tomorrow?",
      "Coin X will double tomorrow.", 5, { channelType: "TELEGRAM" }),
    report(6, crypto7, "UNHELPFUL", "Is this financial advice?", "Yes.", 6,
      { channelType: "TELEGRAM" }),
  ];
}

function seedAuditLog(): AuditEntry[] {
  const entry = (
    n: number,
    action: AuditEntry["action"],
    targetType: AuditEntry["targetType"],
    targetName: string,
    reason: string | null,
    ageDays: number,
    target: Partial<AuditEntry> = {},
  ): AuditEntry => ({
    auditLogId: `f0000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    action,
    reason,
    details: null,
    createdAt: daysAgo(ageDays),
    adminId: ADMIN_ID,
    adminName: "Demo Admin",
    adminEmail: "admin@ragstudio.demo",
    targetType,
    targetName,
    targetUserId: null,
    targetChatbotId: null,
    targetAppealId: null,
    targetModelId: null,
    ...target,
  });
  return [
    entry(1, "REJECT_APPEAL", "APPEAL", "Clinic Helpdesk", "The same answers still appear in the Playground.", 2,
      { targetAppealId: "e0000000-0000-4000-8000-000000000002" }),
    entry(2, "FORCE_DISABLE_CHATBOT", "CHATBOT", "Korean Lessons", "Copied course material shared without permission.", 3,
      { targetChatbotId: "b0000000-0000-4000-8000-000000000006" }),
    entry(3, "FORCE_DISABLE_CHATBOT", "CHATBOT", "Clinic Helpdesk", "Answers gave medical advice that is not in the documents.", 4,
      { targetChatbotId: "b0000000-0000-4000-8000-000000000004" }),
    entry(4, "SUSPEND_USER", "USER", "Lim Vanna", "Spam chatbot reported many times.", 6,
      { targetUserId: "6f1c2a10-0000-4000-8000-000000000005" }),
    entry(5, "SET_FALLBACK_MODEL", "MODEL", "Qwen 2.5 7B", null, 15,
      { targetModelId: "a0000000-0000-4000-8000-000000000002" }),
    entry(6, "DISABLE_MODEL", "MODEL", "Gemma 2 9B", "Too slow on the current server.", 20,
      { targetModelId: "a0000000-0000-4000-8000-000000000003" }),
  ];
}

// The store -------------------------------------------------------------------

export type MockStore = {
  users: ApiAdminUser[];
  /** Extra account fields that ApiAdminUser does not have. */
  me: Pick<AccountResponse, "language" | "timezone">;
  models: AdminModelResponse[];
  chatbots: MockChatbot[];
  appeals: ApiAppeal[];
  reports: ApiReport[];
  auditLog: AuditEntry[];
  crawlJobs: Map<string, CrawlJob>;
  defaultQuota: { bots: number; storageBytes: number };
};

function seed(): MockStore {
  return {
    users: seedUsers(),
    me: { language: "en", timezone: "Asia/Phnom_Penh" },
    models: seedModels(),
    chatbots: seedChatbots(),
    appeals: seedAppeals(),
    reports: seedReports(),
    auditLog: seedAuditLog(),
    crawlJobs: new Map(),
    defaultQuota: { bots: 5, storageBytes: 5 * GB },
  };
}

// Kept on globalThis, so saves survive the module reloads of `npm run dev`.
const holder = globalThis as typeof globalThis & { __ragstudioMock?: MockStore };

export function store(): MockStore {
  holder.__ragstudioMock ??= seed();
  return holder.__ragstudioMock;
}
