// MOCK BACKEND, used only when API_MOCK=on (see lib/api.ts).
// Answers every Gateway path the app calls with data from ./data.ts, so the
// app runs while the backend is down. Server only. Saves stay in memory.
//
// To add a path: add a line to `routes` below with the same method and path
// as the service that calls it.

import { cookies } from "next/headers";
import { GUEST_MESSAGES } from "@/constants/messages";
import { readDemoSession } from "@/features/auth-demo/config";
import type { AccountResponse } from "@/features/account/types";
import type { AuditEntry } from "@/features/audit-log/types";
import type { ChatbotDetail } from "@/features/chatbots/types";
import type { CrawlJob, DocumentResponse } from "@/features/knowledge-base/types";
import type { ApiAdminChatbot, ApiChannel } from "@/features/moderation/types";
import type { ApiAdminUser } from "@/features/users/types";
import { ApiError } from "@/lib/api";
import type { ApiAdminAppeal } from "@/types/appeal";
import {
  ADMIN_ID,
  ME_ID,
  daysAgo,
  defaultConfig,
  store,
  type MockChatbot,
} from "./data";

type Query = Record<string, string | number | boolean | null | undefined>;
type Body = Record<string, unknown>;
type Handler = (args: { match: string[]; query: Query; body: Body }) => unknown;

const DAY_MS = 86_400_000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
/** A new upload is QUEUED, then READY after this long. */
const INDEXING_MS = 4_000;

/**
 * Who "me" is for this call: Demo Admin when the demo session is an admin,
 * Demo User otherwise. Set right before each handler runs; the handlers do
 * not wait on anything, so two calls never mix up their user.
 */
let currentUserId = ME_ID;

async function readCurrentUser() {
  try {
    const session = readDemoSession(await cookies());
    return session?.role === "admin" ? ADMIN_ID : ME_ID;
  } catch {
    // No request around this call (or no demo session): the demo user.
    return ME_ID;
  }
}

function fail(errorCode: string, status: number): never {
  throw new ApiError(errorCode, status);
}

function text(query: Query, name: string) {
  const value = query[name];
  return value === undefined || value === null || value === "" ? undefined : String(value);
}

function list(query: Query, name: string) {
  return text(query, name)?.split(",").filter(Boolean);
}

/** One page of `items`, in the shape every list endpoint uses. */
function paged<T>(items: T[], query: Query) {
  const page = Number(text(query, "page") ?? 0);
  const size = Number(text(query, "size") ?? 20);
  return {
    items: items.slice(page * size, page * size + size),
    page,
    size,
    totalItems: items.length,
  };
}

// Days and numbers ------------------------------------------------------------

const today = () => new Date().toISOString().slice(0, 10);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const addDays = (day: string, n: number) => toDay(dayMs(day) + n * DAY_MS);

/** A number from 0 to 999 that is always the same for the same key. */
function seeded(key: string) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 1000;
}

type Totals = {
  messages: number;
  sessions: number;
  guests: number;
  unanswered: number;
  helpful: number;
  notHelpful: number;
  fallback: number;
  tokens: number;
};

const ZERO: Totals = {
  messages: 0, sessions: 0, guests: 0, unanswered: 0,
  helpful: 0, notHelpful: 0, fallback: 0, tokens: 0,
};

/** Messages one chatbot answered on one day. 0 before it existed and after today. */
function messagesOn(bot: MockChatbot, day: string) {
  if (day > today() || day < bot.detail.createdAt.slice(0, 10)) return 0;
  const weekend = [0, 6].includes(new Date(dayMs(day)).getUTCDay()) ? 0.6 : 1;
  return Math.round(bot.activity * weekend * (15 + (seeded(bot.detail.id + day) % 45)));
}

function totalsOf(messages: number): Totals {
  const sessions = Math.round(messages / 3.2);
  return {
    messages,
    sessions,
    guests: Math.round(sessions * 0.85),
    unanswered: Math.round(messages * 0.06),
    helpful: Math.round(messages * 0.22),
    notHelpful: Math.round(messages * 0.04),
    fallback: 0,
    tokens: messages * 430,
  };
}

function scale(totals: Totals, share: number): Totals {
  return Object.fromEntries(
    Object.entries(totals).map(([key, value]) => [key, Math.round(value * share)]),
  ) as Totals;
}

function messagesBetween(bots: MockChatbot[], from: string, to: string) {
  let sum = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) {
    for (const bot of bots) sum += messagesOn(bot, day);
  }
  return sum;
}

/** The buckets of a trend: one per day, per 7 days, or per calendar month. */
function buckets(from: string, to: string, granularity: string) {
  const result: { from: string; to: string }[] = [];
  let start = from;
  while (start <= to) {
    let end = start;
    if (granularity === "WEEK") end = addDays(start, 6);
    if (granularity === "MONTH") {
      const date = new Date(dayMs(start));
      end = toDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
    }
    if (end > to) end = to;
    result.push({ from: start, to: end });
    start = addDays(end, 1);
  }
  return result;
}

/** The days the overview endpoint covers for one period. */
function periodRange(period: string) {
  const now = today();
  if (period === "DAY") return { from: now, to: now };
  if (period === "WEEK") return { from: addDays(now, -6), to: now };
  const date = new Date(dayMs(now));
  return {
    from: toDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
    to: toDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)),
  };
}

const CHANNEL_SHARE = { PLAYGROUND: 0.05, PUBLIC_LINK: 0.5, WIDGET: 0.35, TELEGRAM: 0.1 };

// Chatbots --------------------------------------------------------------------

/** Moves finished uploads to READY, and a DRAFT chatbot to PENDING once one is. */
function refresh(bot: MockChatbot) {
  for (const doc of bot.documents) {
    const busy = doc.status === "QUEUED" || doc.status === "PROCESSING";
    if (busy && Date.now() - Date.parse(doc.updatedAt) > INDEXING_MS) {
      doc.status = "READY";
      doc.chunkCount = Math.max(3, Math.round((doc.sizeBytes ?? 40_000) / 2_000));
      doc.updatedAt = new Date().toISOString();
    }
  }
  const ready = bot.documents.filter((d) => d.status === "READY").length;
  bot.detail.readyDocumentCount = ready;
  if (bot.detail.status === "DRAFT" && ready > 0) bot.detail.status = "PENDING";
  if (bot.detail.status === "PENDING" && ready === 0) bot.detail.status = "DRAFT";
  bot.detail.messageCount = messagesBetween([bot], bot.detail.createdAt.slice(0, 10), today());
  bot.detail.starterQuestions = bot.starters.map((s) => s.text);
  return bot;
}

function findBot(id: string, ownerOnly = true) {
  const bot = store().chatbots.find(
    (b) => b.detail.id === id && (!ownerOnly || b.ownerId === currentUserId),
  );
  if (!bot) fail("CHATBOT_NOT_FOUND", 404);
  return refresh(bot);
}

const myBots = () => store().chatbots.filter((b) => b.ownerId === currentUserId).map(refresh);

function enabledChannels(bot: MockChatbot): ApiChannel[] {
  const channels: ApiChannel[] = [];
  if (bot.channels.publicLink?.enabled) channels.push("PUBLIC_LINK");
  if (bot.channels.widget?.enabled) channels.push("WIDGET");
  if (bot.channels.telegram?.status === "CONNECTED") channels.push("TELEGRAM");
  return channels;
}

function summary(bot: MockChatbot) {
  const { id, name, description, status, messageCount, readyDocumentCount, createdAt, updatedAt } =
    bot.detail;
  return {
    id, name, description, status, messageCount, readyDocumentCount, createdAt, updatedAt,
    channels: enabledChannels(bot),
  };
}

function adminChatbot(bot: MockChatbot): ApiAdminChatbot {
  return {
    id: bot.detail.id,
    ownerId: bot.ownerId,
    name: bot.detail.name,
    status: bot.detail.status,
    channels: enabledChannels(bot),
    disabledReason: bot.detail.disabledReason,
    disabledAt: bot.detail.disabledAt,
  };
}

function touch(bot: MockChatbot) {
  bot.detail.updatedAt = new Date().toISOString();
  return bot.detail;
}

/** Owner status changes: publish, pause, resume. */
function changeStatus(bot: MockChatbot, action: string): ChatbotDetail {
  const { status } = bot.detail;
  if (action === "publish" && status === "PENDING") {
    if (bot.detail.readyDocumentCount === 0 || enabledChannels(bot).length === 0) {
      fail("PUBLISH_CHECKLIST_FAILED", 409);
    }
    bot.detail.status = "ACTIVE";
    bot.detail.publishedAt ??= new Date().toISOString();
  } else if (action === "pause" && status === "ACTIVE") {
    bot.detail.status = "PAUSED";
  } else if (action === "resume" && status === "PAUSED") {
    bot.detail.status = "ACTIVE";
  } else {
    fail("INVALID_STATUS_TRANSITION", 409);
  }
  return touch(bot);
}

function starterRoutes(bot: MockChatbot) {
  bot.starters.forEach((s, i) => (s.position = i));
  return bot.starters;
}

// Documents -------------------------------------------------------------------

const FILE_TYPES: Record<string, DocumentResponse["type"]> = {
  pdf: "PDF", docx: "DOCX", txt: "TXT", md: "MD", xlsx: "XLSX",
};

function storageUsed(ownerId: string) {
  return store()
    .chatbots.filter((b) => b.ownerId === ownerId)
    .flatMap((b) => b.documents)
    .reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0);
}

function uploadDocument(bot: MockChatbot, body: unknown): DocumentResponse {
  const file = body instanceof FormData ? body.get("file") : null;
  if (!(file instanceof File)) fail("VALIDATION_FAILED", 400);
  const type = FILE_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
  if (!type) fail("UNSUPPORTED_FILE_TYPE", 400);
  if (file.size > MAX_FILE_BYTES) fail("FILE_TOO_LARGE", 413);
  const owner = findUser(bot.ownerId);
  if (storageUsed(bot.ownerId) + file.size > owner.quota.maxStorageBytes) {
    fail("STORAGE_LIMIT_REACHED", 409);
  }
  const now = new Date().toISOString();
  const doc: DocumentResponse = {
    id: crypto.randomUUID(),
    name: file.name,
    type,
    sourceUrl: null,
    sizeBytes: file.size,
    status: "QUEUED",
    failedReason: null,
    chunkCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  bot.documents.unshift(doc);
  touch(bot);
  return doc;
}

function findDoc(bot: MockChatbot, id: string) {
  const doc = bot.documents.find((d) => d.id === id);
  if (!doc) fail("DOCUMENT_NOT_FOUND", 404);
  return doc;
}

function requeue(doc: DocumentResponse) {
  doc.status = "QUEUED";
  doc.failedReason = null;
  doc.updatedAt = new Date().toISOString();
}

function startCrawl(urls: string[]): CrawlJob {
  if (urls.length < 1 || urls.length > 10) fail("VALIDATION_FAILED", 400);
  const job: CrawlJob = {
    id: crypto.randomUUID(),
    status: "READY",
    failedReason: null,
    createdAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    pages: urls.map((url) => ({
      id: crypto.randomUUID(),
      url,
      title: `Mock page: ${url.replace(/^https?:\/\//, "")}`,
      content: "This is mock text scraped from the page. The real backend is not used.",
      status: "FETCHED",
      failedReason: null,
      selected: true,
      documentId: null,
    })),
  };
  store().crawlJobs.set(job.id, job);
  return job;
}

function importPages(bot: MockChatbot, jobId: string, pageIds: string[]) {
  const job = store().crawlJobs.get(jobId);
  if (!job) fail("NOT_FOUND", 404);
  const results = (job.pages ?? [])
    .filter((page) => pageIds.includes(page.id))
    .map((page) => {
      const existing = bot.documents.find((d) => d.sourceUrl === page.url);
      if (existing) {
        return { pageId: page.id, url: page.url, outcome: "DUPLICATE" as const,
          documentId: null, existingDocumentId: existing.id, reason: null };
      }
      const now = new Date().toISOString();
      const doc: DocumentResponse = {
        id: crypto.randomUUID(),
        name: page.url.replace(/^https?:\/\//, ""),
        type: "WEB",
        sourceUrl: page.url,
        sizeBytes: null,
        status: "QUEUED",
        failedReason: null,
        chunkCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      bot.documents.unshift(doc);
      page.documentId = doc.id;
      return { pageId: page.id, url: page.url, outcome: "IMPORTED" as const,
        documentId: doc.id, existingDocumentId: null, reason: null };
    });
  job.status = "IMPORTED";
  return { crawlJobId: job.id, results };
}

// Users and account -----------------------------------------------------------

function findUser(id: string) {
  const user = store().users.find((u) => u.userId === id);
  if (!user) fail("USER_NOT_FOUND", 404);
  user.quota.botCount = store().chatbots.filter((b) => b.ownerId === id).length;
  user.quota.storageUsedBytes = storageUsed(id);
  return user;
}

function myAccount(): AccountResponse {
  const me = findUser(currentUserId);
  return {
    userId: me.userId,
    email: me.email,
    fullName: me.fullName ?? "",
    avatarKey: me.avatarKey,
    language: store().me.language,
    timezone: store().me.timezone,
    role: me.role,
    signupMethod: me.signupMethod,
    status: me.status,
    quota: me.quota,
    deletionRequestedAt: me.deletionRequestedAt,
    createdAt: me.createdAt,
  };
}

function requireReason(body: Body) {
  if (typeof body.reason !== "string" || !body.reason.trim()) fail("REASON_REQUIRED", 400);
  return body.reason.trim();
}

/** Saves one admin action in the audit log. */
function audit(
  action: AuditEntry["action"],
  target: Partial<AuditEntry> & { targetType: AuditEntry["targetType"]; targetName: string },
  reason: string | null,
) {
  store().auditLog.unshift({
    auditLogId: crypto.randomUUID(),
    action,
    reason,
    details: null,
    createdAt: new Date().toISOString(),
    adminId: ADMIN_ID,
    adminName: "Demo Admin",
    adminEmail: "admin@ragstudio.demo",
    targetUserId: null,
    targetChatbotId: null,
    targetAppealId: null,
    targetModelId: null,
    ...target,
  });
}

function userAction(id: string, body: Body, action: AuditEntry["action"], change?: (u: ApiAdminUser) => void) {
  const reason = requireReason(body);
  const user = findUser(id);
  change?.(user);
  audit(action, { targetType: "USER", targetName: user.fullName ?? user.email, targetUserId: id }, reason);
  return user;
}

// Appeals and models ----------------------------------------------------------

function adminAppeal(id: string): ApiAdminAppeal {
  const appeal = store().appeals.find((a) => a.id === id);
  if (!appeal) fail("APPEAL_NOT_FOUND", 404);
  const bot = findBot(appeal.chatbotId, false);
  return {
    ...appeal,
    chatbotName: bot.detail.name,
    chatbotStatus: bot.detail.status,
    chatbotDisabledReason: bot.detail.disabledReason,
  };
}

function decideAppeal(id: string, body: Body, approve: boolean) {
  const appeal = store().appeals.find((a) => a.id === id);
  if (!appeal) fail("APPEAL_NOT_FOUND", 404);
  if (appeal.status !== "PENDING") fail("APPEAL_ALREADY_DECIDED", 409);
  const reason = approve ? (typeof body.reason === "string" ? body.reason : null) : requireReason(body);
  appeal.status = approve ? "APPROVED" : "REJECTED";
  appeal.decisionReason = reason;
  appeal.decidedAt = new Date().toISOString();
  appeal.decidedBy = ADMIN_ID;
  const bot = findBot(appeal.chatbotId, false);
  if (approve) reenable(bot);
  audit(approve ? "APPROVE_APPEAL" : "REJECT_APPEAL",
    { targetType: "APPEAL", targetName: bot.detail.name, targetAppealId: id }, reason);
  return adminAppeal(id);
}

function reenable(bot: MockChatbot) {
  Object.assign(bot.detail, {
    status: "PAUSED", disabledReason: null, disabledAt: null, disabledBy: null, disabledByName: null,
  });
}

function findModel(id: string) {
  const model = store().models.find((m) => m.id === id);
  if (!model) fail("MODEL_NOT_FOUND", 404);
  return model;
}

function modelInUse(id: string) {
  const model = findModel(id);
  if (model.defaultChat || model.defaultEmbedding || model.systemFallback) {
    fail("MODEL_IN_USE", 409);
  }
  return model;
}

function adminModels() {
  return store().models.map((model) => ({
    ...model,
    chatbotCount: store().chatbots.filter(
      (b) => b.detail.config.chatModelId === model.id || b.detail.config.embeddingModelId === model.id,
    ).length,
  }));
}

function modelAction(id: string, body: Body, action: AuditEntry["action"], change: (m: ReturnType<typeof findModel>) => void, needsReason = true) {
  const reason = needsReason ? requireReason(body) : null;
  const model = findModel(id);
  change(model);
  audit(action, { targetType: "MODEL", targetName: model.name, targetModelId: id }, reason);
  return model;
}

// Admin analytics -------------------------------------------------------------

function adminCards() {
  const { users, chatbots, reports, appeals } = store();
  chatbots.forEach(refresh);
  const owners = users.filter((u) => u.role === "USER");
  const byStatus: Record<string, number> = {};
  for (const bot of chatbots) byStatus[bot.detail.status] = (byStatus[bot.detail.status] ?? 0) + 1;
  const now = today();
  const month = periodRange("MONTH");
  const lastMonthEnd = addDays(month.from, -1);
  const lastMonthStart = lastMonthEnd.slice(0, 8) + "01";
  return {
    users: {
      registered: owners.length,
      active: owners.filter((u) => u.status === "ACTIVE").length,
      unverified: owners.filter((u) => u.status === "UNVERIFIED").length,
    },
    chatbots: { total: chatbots.length, published: byStatus.ACTIVE ?? 0, byStatus },
    messages: {
      today: messagesBetween(chatbots, now, now),
      yesterday: messagesBetween(chatbots, addDays(now, -1), addDays(now, -1)),
      thisMonth: messagesBetween(chatbots, month.from, now),
      lastMonth: messagesBetween(chatbots, lastMonthStart, lastMonthEnd),
    },
    openReports: reports.filter((r) => r.status === "OPEN").length,
    pendingAppeals: appeals.filter((a) => a.status === "PENDING").length,
  };
}

function platformTrends(query: Query) {
  const from = text(query, "from") ?? today();
  const to = text(query, "to") ?? today();
  const granularity = text(query, "granularity") ?? "DAY";
  const { chatbots } = store();
  return {
    granularity, from, to,
    points: buckets(from, to, granularity).map((range) => {
      const messages = messagesBetween(chatbots, range.from, range.to);
      const days = (dayMs(range.to) - dayMs(range.from)) / DAY_MS + 1;
      const created = chatbots.filter((b) => {
        const day = b.detail.createdAt.slice(0, 10);
        return day >= range.from && day <= range.to;
      }).length;
      return {
        ...range,
        newUsers: Math.round(((seeded(`u${range.from}`) % 4) * days) / 3),
        activeUsers: 2 + (seeded(`a${range.from}`) % 4),
        chatbots: chatbots.length,
        chatbotsCreated: created,
        publishedChatbots: chatbots.filter((b) => b.detail.status === "ACTIVE").length,
        messages,
        storageUsedBytes: store().users.reduce((sum, u) => sum + storageUsed(u.userId), 0),
        tokens: messages * 430,
        messagesByChannel: Object.fromEntries(
          Object.entries(CHANNEL_SHARE).map(([key, share]) => [key, Math.round(messages * share)]),
        ),
      };
    }),
  };
}

function modelTokens(query: Query) {
  const from = text(query, "from") ?? today();
  const to = text(query, "to") ?? today();
  const granularity = text(query, "granularity") ?? "DAY";
  const shares = [0.75, 0.25];
  const chat = store().models.filter((m) => m.type === "CHAT").slice(0, 2);
  return {
    from, to,
    models: chat.map((model, i) => ({
      modelId: model.id,
      points: buckets(from, to, granularity).map((range) => {
        const messages = Math.round(messagesBetween(store().chatbots, range.from, range.to) * shares[i]);
        return { ...range, messages, tokens: messages * 430 };
      }),
    })),
  };
}

function usageByUser(query: Query) {
  const from = text(query, "from") ?? today();
  const to = text(query, "to") ?? today();
  const ids = list(query, "userIds") ?? store().users.map((u) => u.userId);
  return ids.map((userId) => {
    const messages = messagesBetween(store().chatbots.filter((b) => b.ownerId === userId), from, to);
    return { userId, messages, tokens: messages * 430 };
  });
}

function liveSessions() {
  const hourNow = new Date().getUTCHours();
  const byHour = Array.from({ length: hourNow + 1 }, (_, hour) => ({
    hour: `${today()}T${String(hour).padStart(2, "0")}:00:00Z`,
    sessions: seeded(`h${today()}${hour}`) % 12,
  }));
  const peak = byHour.reduce((best, h) => (h.sessions > best.sessions ? h : best), byHour[0]);
  return {
    now: seeded(`now${Math.floor(Date.now() / 60_000)}`) % 8,
    peak: { sessions: peak.sessions, at: peak.hour },
    byHour,
  };
}

function llmHealth() {
  return {
    server: "mock-ollama:11434",
    status: "HEALTHY",
    checkedAt: new Date().toISOString(),
    modelsLoaded: store().models.filter((m) => m.enabled).length,
    modelsInstalled: store().models.length,
    models: store().models.map((m) => ({
      modelId: m.id,
      modelKey: m.modelKey,
      type: m.type,
      status: m.enabled ? "OPERATIONAL" : "NOT_INSTALLED",
      installed: m.enabled,
      calls: m.enabled ? 100 + seeded(m.id) : 0,
      avgLatencyMs: m.enabled ? 400 + seeded(m.id) : null,
      avgLatency: m.enabled
        ? { last24hMs: 420 + seeded(m.id), last7dMs: 450 + seeded(m.id), last30dMs: 480 + seeded(m.id) }
        : null,
    })),
  };
}

// Owner analytics -------------------------------------------------------------

const UNANSWERED = [
  "Can I bring my pet to work?",
  "Is there a gym on campus?",
  "How do I change my bank account?",
  "Do you have parking for visitors?",
  "What is the Wi-Fi password?",
];

function unanswered(bot: MockChatbot, query: Query) {
  const items = UNANSWERED.map((questionText, i) => ({
    questionText,
    askCount: 2 + (seeded(bot.detail.id + i) % 9),
    unansweredCount: 1 + (seeded(bot.detail.id + i) % 7),
    lastAskedAt: daysAgo(i, 3),
    channel: (["PUBLIC_LINK", "WIDGET", "TELEGRAM"] as const)[i % 3],
    lastBotReply: GUEST_MESSAGES.notFound,
  }));
  return paged(items, query);
}

function languages(bot: MockChatbot, query: Query) {
  const from = text(query, "from") ?? today();
  const to = text(query, "to") ?? today();
  const total = messagesBetween([bot], from, to);
  const shares = { en: 55, km: 35, ko: 10 };
  return {
    from, to, totalMessages: total,
    languages: Object.entries(shares).map(([language, percent]) => ({
      language, percent, messages: Math.round((total * percent) / 100),
    })),
  };
}

// Chat (Playground and guests) ------------------------------------------------

const encoder = new TextEncoder();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A made-up answer, streamed as server-sent events like the chat service does. */
function answerStream(bot: MockChatbot, question: string, sessionId: string, signal?: AbortSignal) {
  const source = bot.documents.find((d) => d.status === "READY");
  const answer = source
    ? `This is a **mock answer** (the backend is not used). Your question was: "${question}". ` +
      `In a real chat the answer comes from **${source.name}** (1).`
    : GUEST_MESSAGES.notFound;
  const done = {
    sessionId,
    messageId: crypto.randomUUID(),
    retrievedChunks: source
      ? [{
          markerNo: 1,
          documentId: source.id,
          documentName: source.name,
          snippet: "Mock passage from the document. The real text shows when the backend is on.",
          locationLabel: source.type === "WEB" ? source.sourceUrl : "Page 1",
          chunkId: crypto.randomUUID(),
        }]
      : [],
  };

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      for (const word of answer.split(/(?<= )/)) {
        if (signal?.aborted) break;
        send("token", word);
        await sleep(30);
      }
      send("done", done);
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
}

/** The chatbot behind a public link or widget token, if guests may chat with it. */
function guestBot(token: string) {
  const bot = store().chatbots.find(
    (b) => b.channels.publicLink?.token === token || b.channels.widget?.token === token,
  );
  if (!bot) fail("CHATBOT_NOT_FOUND", 404);
  refresh(bot);
  if (bot.detail.status === "PAUSED") fail("CHATBOT_PAUSED", 409);
  if (bot.detail.status === "DISABLED") fail("CHATBOT_DISABLED", 409);
  if (bot.detail.status !== "ACTIVE") fail("CHANNEL_UNAVAILABLE", 409);
  const channel = bot.channels.publicLink?.token === token ? bot.channels.publicLink : bot.channels.widget;
  if (!channel?.enabled) fail("CHANNEL_UNAVAILABLE", 409);
  return bot;
}

// Routes ----------------------------------------------------------------------

const ID = "([^/]+)";

const routes: [string, RegExp, Handler][] = [
  // Account
  ["GET", /^\/api\/account\/me$/, () => myAccount()],
  ["PATCH", /^\/api\/account\/me$/, ({ body }) => {
    const me = findUser(currentUserId);
    if (typeof body.fullName === "string") me.fullName = body.fullName;
    if (typeof body.language === "string") store().me.language = body.language;
    if (typeof body.timezone === "string") store().me.timezone = body.timezone;
    return myAccount();
  }],
  ["DELETE", /^\/api\/account\/me$/, ({ body }) => {
    const me = findUser(currentUserId);
    if (body.email !== me.email) fail("EMAIL_CONFIRMATION_MISMATCH", 400);
    me.status = "PENDING_DELETION";
    me.deletionRequestedAt = new Date().toISOString();
    return myAccount();
  }],
  ["POST", /^\/api\/account\/me\/restore$/, () => {
    const me = findUser(currentUserId);
    me.status = "ACTIVE";
    me.deletionRequestedAt = null;
    return myAccount();
  }],
  ["PUT", /^\/api\/account\/me\/email$/, () => undefined],
  ["PUT", /^\/api\/account\/me\/avatar$/, () => myAccount()],
  ["DELETE", /^\/api\/account\/me\/avatar$/, () => myAccount()],

  // Chatbots
  ["GET", /^\/api\/chatbots$/, ({ query }) => paged(myBots().map(summary), query)],
  ["POST", /^\/api\/chatbots$/, ({ body }) => {
    const me = findUser(currentUserId);
    if (me.quota.botCount >= me.quota.maxBots) fail("CHATBOT_QUOTA_EXCEEDED", 409);
    const now = new Date().toISOString();
    const bot: MockChatbot = {
      ownerId: currentUserId,
      activity: 0,
      documents: [],
      channels: {},
      starters: [],
      detail: {
        id: crypto.randomUUID(),
        name: String(body.name ?? ""),
        description: String(body.description ?? ""),
        status: "DRAFT",
        ownerOffline: false,
        messageCount: 0,
        readyDocumentCount: 0,
        disabledReason: null,
        disabledAt: null,
        disabledBy: null,
        disabledByName: null,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
        config: defaultConfig(
          body.chatModelId ? String(body.chatModelId) : undefined,
          body.embeddingModelId ? String(body.embeddingModelId) : undefined,
        ),
        starterQuestions: [],
      },
    };
    store().chatbots.push(bot);
    return bot.detail;
  }],
  ["GET", new RegExp(`^/api/chatbots/${ID}$`), ({ match }) => findBot(match[0]).detail],
  ["PUT", new RegExp(`^/api/chatbots/${ID}$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    bot.detail.name = String(body.name ?? bot.detail.name);
    bot.detail.description = String(body.description ?? bot.detail.description);
    return touch(bot);
  }],
  ["DELETE", new RegExp(`^/api/chatbots/${ID}$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    if (body.confirmName !== bot.detail.name) fail("NAME_CONFIRMATION_MISMATCH", 400);
    store().chatbots = store().chatbots.filter((b) => b !== bot);
    return undefined;
  }],
  ["PUT", new RegExp(`^/api/chatbots/${ID}/config$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    // The embedding model never changes after creation.
    const { confirmReindex: _confirm, ...config } = body;
    void _confirm;
    Object.assign(bot.detail.config, config, { embeddingModelId: bot.detail.config.embeddingModelId });
    return touch(bot);
  }],
  ["POST", new RegExp(`^/api/chatbots/${ID}/(publish|pause|resume)$`), ({ match }) =>
    changeStatus(findBot(match[0]), match[1])],

  // Starter questions
  ["GET", new RegExp(`^/api/chatbots/${ID}/starter-questions$`), ({ match }) =>
    starterRoutes(findBot(match[0]))],
  ["POST", new RegExp(`^/api/chatbots/${ID}/starter-questions$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    if (bot.starters.length >= 4) fail("STARTER_QUESTION_LIMIT_REACHED", 409);
    const question = { id: crypto.randomUUID(), text: String(body.text ?? ""), position: bot.starters.length };
    bot.starters.push(question);
    return question;
  }],
  ["PUT", new RegExp(`^/api/chatbots/${ID}/starter-questions/order$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    const ids = (body.ids as string[]) ?? [];
    if (ids.length !== bot.starters.length) fail("STARTER_QUESTION_ORDER_INVALID", 400);
    bot.starters = ids.map((id) => bot.starters.find((s) => s.id === id) ?? fail("STARTER_QUESTION_ORDER_INVALID", 400));
    return starterRoutes(bot);
  }],
  ["PUT", new RegExp(`^/api/chatbots/${ID}/starter-questions/${ID}$`), ({ match, body }) => {
    const question = findBot(match[0]).starters.find((s) => s.id === match[1]);
    if (!question) fail("NOT_FOUND", 404);
    question.text = String(body.text ?? question.text);
    return question;
  }],
  ["DELETE", new RegExp(`^/api/chatbots/${ID}/starter-questions/${ID}$`), ({ match }) => {
    const bot = findBot(match[0]);
    bot.starters = bot.starters.filter((s) => s.id !== match[1]);
    starterRoutes(bot);
    return undefined;
  }],

  // Channels
  ["GET", new RegExp(`^/api/chatbots/${ID}/channels$`), ({ match }) => findBot(match[0]).channels],
  ["POST", new RegExp(`^/api/chatbots/${ID}/channels/public-link$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    const token = `link-${crypto.randomUUID().slice(0, 8)}`;
    bot.channels.publicLink = {
      channelId: bot.channels.publicLink?.channelId ?? crypto.randomUUID(),
      enabled: bot.channels.publicLink?.enabled ?? false,
      token,
      url: `http://localhost:3000/c/${token}`,
      expiresAt: (body.expiresAt as string) ?? null,
      createdAt: new Date().toISOString(),
    };
    return bot.channels.publicLink;
  }],
  ["PUT", new RegExp(`^/api/chatbots/${ID}/channels/public-link$`), ({ match, body }) => {
    const link = findBot(match[0]).channels.publicLink;
    if (!link) fail("CHANNEL_NOT_FOUND", 404);
    link.enabled = Boolean(body.enabled);
    link.expiresAt = (body.expiresAt as string) ?? null;
    return link;
  }],
  ["PUT", new RegExp(`^/api/chatbots/${ID}/channels/widget$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    const token = bot.channels.widget?.token ?? `wk_${crypto.randomUUID().slice(0, 12)}`;
    bot.channels.widget = {
      channelId: bot.channels.widget?.channelId ?? crypto.randomUUID(),
      enabled: Boolean(body.enabled),
      token,
      allowedDomains: (body.allowedDomains as string[]) ?? [],
      snippet: `<script src="https://cdn.ragstudio.dev/widget.js" data-key="${token}" async></script>`,
    };
    return bot.channels.widget;
  }],
  ["POST", new RegExp(`^/api/chatbots/${ID}/channels/telegram$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    if (!/^\d+:[\w-]{20,}$/.test(String(body.botToken ?? ""))) fail("TELEGRAM_TOKEN_INVALID", 400);
    bot.channels.telegram = {
      channelId: crypto.randomUUID(),
      status: "CONNECTED",
      botUsername: `${bot.detail.name.toLowerCase().replace(/\W+/g, "_")}_bot`,
      errorReason: null,
      connectedAt: new Date().toISOString(),
    };
    return bot.channels.telegram;
  }],
  ["DELETE", new RegExp(`^/api/chatbots/${ID}/channels/telegram$`), ({ match }) => {
    findBot(match[0]).channels.telegram = null;
    return undefined;
  }],

  // Owner appeals
  ["GET", new RegExp(`^/api/chatbots/${ID}/appeals$`), ({ match }) => {
    findBot(match[0]);
    return store().appeals
      .filter((a) => a.chatbotId === match[0])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }],
  ["POST", new RegExp(`^/api/chatbots/${ID}/appeals$`), ({ match, body }) => {
    const bot = findBot(match[0]);
    if (bot.detail.status !== "DISABLED") fail("APPEAL_NOT_ALLOWED", 409);
    if (store().appeals.some((a) => a.chatbotId === match[0] && a.status === "PENDING")) {
      fail("APPEAL_PENDING", 409);
    }
    const appeal = {
      id: crypto.randomUUID(),
      chatbotId: match[0],
      ownerId: currentUserId,
      message: String(body.message ?? ""),
      status: "PENDING" as const,
      decisionReason: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
      decidedBy: null,
    };
    store().appeals.unshift(appeal);
    return appeal;
  }],

  // Models
  ["GET", /^\/api\/models$/, () => {
    const enabled = store().models.filter((m) => m.enabled);
    return {
      chat: enabled.filter((m) => m.type === "CHAT"),
      embedding: enabled.filter((m) => m.type === "EMBEDDING"),
    };
  }],
  ["GET", /^\/api\/admin\/models$/, () => adminModels()],
  ["POST", /^\/api\/admin\/models$/, ({ body }) => {
    if (store().models.some((m) => m.modelKey === body.modelKey)) fail("MODEL_ALREADY_EXISTS", 409);
    const type = body.type === "EMBEDDING" ? "EMBEDDING" : "CHAT";
    const model = {
      id: crypto.randomUUID(),
      name: String(body.name ?? ""),
      modelKey: String(body.modelKey ?? ""),
      type: type as "CHAT" | "EMBEDDING",
      dimensions: type === "EMBEDDING" ? 768 : null,
      contextWindow: 8192,
      enabled: true,
      defaultChat: false,
      defaultEmbedding: false,
      systemFallback: false,
    };
    store().models.push(model);
    audit("ADD_MODEL", { targetType: "MODEL", targetName: model.name, targetModelId: model.id }, null);
    return model;
  }],
  ["POST", new RegExp(`^/api/admin/models/${ID}/enable$`), ({ match, body }) =>
    modelAction(match[0], body, "ENABLE_MODEL", (m) => (m.enabled = true))],
  ["POST", new RegExp(`^/api/admin/models/${ID}/disable$`), ({ match, body }) => {
    modelInUse(match[0]);
    return modelAction(match[0], body, "DISABLE_MODEL", (m) => (m.enabled = false));
  }],
  ["DELETE", new RegExp(`^/api/admin/models/${ID}$`), ({ match, body }) => {
    modelInUse(match[0]);
    modelAction(match[0], body, "REMOVE_MODEL", () => undefined);
    store().models = store().models.filter((m) => m.id !== match[0]);
    return undefined;
  }],
  ["POST", new RegExp(`^/api/admin/models/${ID}/default$`), ({ match, body }) =>
    modelAction(match[0], body, "SET_DEFAULT_MODEL", (model) => {
      for (const m of store().models) {
        if (m.type !== model.type) continue;
        if (model.type === "CHAT") m.defaultChat = m === model;
        else m.defaultEmbedding = m === model;
      }
    }, false)],
  ["POST", new RegExp(`^/api/admin/models/${ID}/fallback$`), ({ match, body }) =>
    modelAction(match[0], body, "SET_FALLBACK_MODEL", (model) => {
      for (const m of store().models) m.systemFallback = m === model;
    }, false)],
  ["DELETE", new RegExp(`^/api/admin/models/${ID}/fallback$`), ({ match, body }) =>
    modelAction(match[0], body, "UNSET_FALLBACK_MODEL", (m) => (m.systemFallback = false), false)],

  // Knowledge base
  ["GET", new RegExp(`^/api/knowledge/chatbots/${ID}/documents/summary$`), ({ match }) => {
    const docs = findBot(match[0], false).documents;
    const storageBytes = docs.reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0);
    return {
      documentCount: docs.length,
      readyCount: docs.filter((d) => d.status === "READY").length,
      storageBytes,
      indexSize: Math.round(storageBytes * 0.3),
    };
  }],
  ["GET", new RegExp(`^/api/knowledge/chatbots/${ID}/documents$`), ({ match, query }) =>
    paged(findBot(match[0]).documents, query)],
  ["POST", new RegExp(`^/api/knowledge/chatbots/${ID}/documents$`), ({ match, body }) =>
    uploadDocument(findBot(match[0]), body)],
  ["GET", new RegExp(`^/api/knowledge/chatbots/${ID}/documents/${ID}/source-url$`), () =>
    fail("SOURCE_NOT_AVAILABLE", 404)],
  ["PATCH", new RegExp(`^/api/knowledge/chatbots/${ID}/documents/${ID}$`), ({ match, body }) => {
    const doc = findDoc(findBot(match[0]), match[1]);
    doc.name = String(body.name ?? doc.name);
    return doc;
  }],
  ["DELETE", new RegExp(`^/api/knowledge/chatbots/${ID}/documents/${ID}$`), ({ match }) => {
    const bot = findBot(match[0]);
    findDoc(bot, match[1]);
    bot.documents = bot.documents.filter((d) => d.id !== match[1]);
    refresh(bot);
    return undefined;
  }],
  ["POST", new RegExp(`^/api/knowledge/chatbots/${ID}/documents/${ID}/(retry|refresh)$`), ({ match }) => {
    const doc = findDoc(findBot(match[0]), match[1]);
    requeue(doc);
    return doc;
  }],
  ["POST", new RegExp(`^/api/knowledge/chatbots/${ID}/crawl-jobs$`), ({ match, body }) => {
    findBot(match[0]);
    return startCrawl((body.urls as string[]) ?? []);
  }],
  ["GET", new RegExp(`^/api/knowledge/chatbots/${ID}/crawl-jobs/${ID}$`), ({ match }) =>
    store().crawlJobs.get(match[1]) ?? fail("NOT_FOUND", 404)],
  ["POST", new RegExp(`^/api/knowledge/chatbots/${ID}/crawl-jobs/${ID}/import$`), ({ match, body }) =>
    importPages(findBot(match[0]), match[1], (body.pageIds as string[]) ?? [])],

  // Owner analytics
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/overview$`), ({ match, query }) => {
    const period = text(query, "period") ?? "DAY";
    const range = periodRange(period);
    return { period, ...range, totals: totalsOf(messagesBetween([findBot(match[0])], range.from, range.to)) };
  }],
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/trends$`), ({ match, query }) => {
    const bot = findBot(match[0]);
    const from = text(query, "from") ?? today();
    const to = text(query, "to") ?? today();
    const granularity = text(query, "granularity") ?? "DAY";
    return {
      granularity, from, to,
      points: buckets(from, to, granularity).map((range) => ({
        ...range, totals: totalsOf(messagesBetween([bot], range.from, range.to)),
      })),
    };
  }],
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/channels$`), ({ match, query }) => {
    const from = text(query, "from") ?? today();
    const to = text(query, "to") ?? today();
    const totals = totalsOf(messagesBetween([findBot(match[0])], from, to));
    return {
      from, to,
      channels: Object.entries(CHANNEL_SHARE).map(([channel, share]) => ({ channel, totals: scale(totals, share) })),
    };
  }],
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/languages$`), ({ match, query }) =>
    languages(findBot(match[0]), query)],
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/questions/unanswered$`), ({ match, query }) =>
    unanswered(findBot(match[0]), query)],
  ["GET", new RegExp(`^/api/analytics/chatbots/${ID}/active-sessions$`), ({ match }) => ({
    activeSessions: findBot(match[0]).detail.status === "ACTIVE" ? 1 + (seeded(match[0]) % 4) : 0,
    windowMinutes: 5,
    asOf: new Date().toISOString(),
  })],
  ["GET", /^\/api\/analytics\/active-sessions$/, () => ({
    activeSessions: myBots().filter((b) => b.detail.status === "ACTIVE").length * 2,
    windowMinutes: 5,
    asOf: new Date().toISOString(),
  })],
  ["GET", /^\/api\/chat\/reports$/, ({ query }) => {
    const chatbotId = text(query, "chatbotId");
    if (chatbotId) findBot(chatbotId);
    const mine = new Set(myBots().map((b) => b.detail.id));
    return paged(
      store().reports
        .filter((r) => (chatbotId ? r.chatbotId === chatbotId : mine.has(r.chatbotId)))
        .map(({ sources: _sources, ...report }) => report),
      query,
    );
  }],

  // Admin: users
  ["GET", /^\/api\/admin\/users$/, ({ query }) => {
    const ids = list(query, "ids");
    const role = text(query, "role");
    const status = text(query, "status");
    const signupMethod = text(query, "signupMethod");
    const lastLoginBefore = text(query, "lastLoginBefore");
    const overQuota = text(query, "overQuota") === "true";
    const users = store().users
      .map((u) => findUser(u.userId))
      .filter((u) =>
        (!ids || ids.includes(u.userId)) &&
        (!role || u.role === role) &&
        (!status || u.status === status) &&
        (!signupMethod || u.signupMethod === signupMethod) &&
        (!lastLoginBefore || (u.lastLoginAt ?? "") < lastLoginBefore) &&
        (!overQuota || u.quota.storageUsedBytes >= u.quota.maxStorageBytes * 0.8));
    return paged(users, query);
  }],
  ["GET", new RegExp(`^/api/admin/users/${ID}$`), ({ match }) => findUser(match[0])],
  ["GET", new RegExp(`^/api/admin/users/${ID}/sessions$`), ({ match }) => {
    const user = findUser(match[0]);
    if (!user.lastLoginAt) return [];
    return [{
      sessionId: crypto.randomUUID(),
      ipAddress: "203.0.113.24",
      startedAt: user.lastLoginAt,
      lastSeenAt: user.lastLoginAt,
      clients: ["ragstudio-web"],
    }];
  }],
  ["POST", new RegExp(`^/api/admin/users/${ID}/suspend$`), ({ match, body }) =>
    userAction(match[0], body, "SUSPEND_USER", (u) => {
      u.status = "SUSPENDED";
      u.suspendedReason = String(body.reason);
      u.suspendedAt = new Date().toISOString();
    })],
  ["POST", new RegExp(`^/api/admin/users/${ID}/reactivate$`), ({ match, body }) =>
    userAction(match[0], body, "REACTIVATE_USER", (u) => {
      u.status = "ACTIVE";
      u.suspendedReason = null;
      u.suspendedAt = null;
    })],
  ["POST", new RegExp(`^/api/admin/users/${ID}/reset-mfa$`), ({ match, body }) => {
    userAction(match[0], body, "RESET_MFA");
    return undefined;
  }],
  ["POST", new RegExp(`^/api/admin/users/${ID}/logout$`), ({ match, body }) => {
    userAction(match[0], body, "FORCE_LOGOUT");
    return undefined;
  }],
  ["PUT", new RegExp(`^/api/admin/users/${ID}/quota$`), ({ match, body }) =>
    userAction(match[0], body, "SET_QUOTA", (u) => {
      u.quota.maxBots = Number(body.maxBots);
      u.quota.maxStorageBytes = Number(body.maxStorageBytes);
    })],
  ["GET", /^\/api\/admin\/settings\/default-quota$/, () => ({
    bots: { defaultValue: store().defaultQuota.bots },
    storageBytes: { defaultValue: store().defaultQuota.storageBytes },
  })],

  // Admin: chatbots and moderation
  ["GET", /^\/api\/admin\/chatbots$/, ({ query }) => {
    const ids = list(query, "ids");
    const status = text(query, "status");
    const ownerId = text(query, "ownerId");
    const { items, totalItems } = paged(
      store().chatbots.map(refresh).filter((b) =>
        (!ids || ids.includes(b.detail.id)) &&
        (!status || b.detail.status === status) &&
        (!ownerId || b.ownerId === ownerId)).map(adminChatbot),
      query,
    );
    return { items, totalItems };
  }],
  ["GET", new RegExp(`^/api/admin/chatbots/${ID}$`), ({ match }) => adminChatbot(findBot(match[0], false))],
  ["POST", new RegExp(`^/api/admin/chatbots/${ID}/disable$`), ({ match, body }) => {
    const reason = requireReason(body);
    const bot = findBot(match[0], false);
    if (bot.detail.status !== "ACTIVE" && bot.detail.status !== "PAUSED") {
      fail("INVALID_STATUS_TRANSITION", 409);
    }
    Object.assign(bot.detail, {
      status: "DISABLED",
      disabledReason: reason,
      disabledAt: new Date().toISOString(),
      disabledBy: ADMIN_ID,
      disabledByName: "Demo Admin",
    });
    audit("FORCE_DISABLE_CHATBOT", { targetType: "CHATBOT", targetName: bot.detail.name, targetChatbotId: bot.detail.id }, reason);
    return adminChatbot(bot);
  }],
  ["POST", new RegExp(`^/api/admin/chatbots/${ID}/reenable$`), ({ match, body }) => {
    const reason = requireReason(body);
    const bot = findBot(match[0], false);
    if (bot.detail.status !== "DISABLED") fail("INVALID_STATUS_TRANSITION", 409);
    reenable(bot);
    audit("REENABLE_CHATBOT", { targetType: "CHATBOT", targetName: bot.detail.name, targetChatbotId: bot.detail.id }, reason);
    return adminChatbot(bot);
  }],
  ["GET", /^\/api\/admin\/moderation\/chatbots$/, ({ query }) => {
    const chatbotStatus = text(query, "chatbotStatus");
    const groups = new Map<string, { chatbotId: string; openReports: number; lastReportAt: string }>();
    for (const r of store().reports.filter((r) => r.status === "OPEN")) {
      const group = groups.get(r.chatbotId) ?? { chatbotId: r.chatbotId, openReports: 0, lastReportAt: r.createdAt };
      group.openReports += 1;
      if (r.createdAt > group.lastReportAt) group.lastReportAt = r.createdAt;
      groups.set(r.chatbotId, group);
    }
    const asc = text(query, "sort") === "openReports,asc";
    const rows = [...groups.values()]
      .filter((g) => !chatbotStatus || store().chatbots.find((b) => b.detail.id === g.chatbotId)?.detail.status === chatbotStatus)
      .sort((a, b) => (asc ? a.openReports - b.openReports : b.openReports - a.openReports));
    return paged(rows, query);
  }],
  ["GET", /^\/api\/admin\/moderation\/reports$/, ({ query }) => {
    const chatbotId = text(query, "chatbotId");
    const status = text(query, "status");
    const { items, totalItems } = paged(
      store().reports
        .filter((r) => (!chatbotId || r.chatbotId === chatbotId) && (!status || r.status === status))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      query,
    );
    return { items, totalItems };
  }],

  // Admin: appeals
  ["GET", /^\/api\/admin\/appeals$/, ({ query }) => {
    const status = text(query, "status");
    const decidedFrom = text(query, "decidedFrom");
    const decidedTo = text(query, "decidedTo");
    return paged(
      store().appeals
        .filter((a) =>
          (!status || a.status === status) &&
          (!decidedFrom || (a.decidedAt ?? "") >= decidedFrom) &&
          (!decidedTo || (a.decidedAt ?? "") < decidedTo))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((a) => adminAppeal(a.id)),
      query,
    );
  }],
  ["GET", new RegExp(`^/api/admin/appeals/${ID}$`), ({ match }) => adminAppeal(match[0])],
  ["POST", new RegExp(`^/api/admin/appeals/${ID}/approve$`), ({ match, body }) => decideAppeal(match[0], body, true)],
  ["POST", new RegExp(`^/api/admin/appeals/${ID}/reject$`), ({ match, body }) => decideAppeal(match[0], body, false)],

  // Admin: analytics, monitoring, audit log
  ["GET", /^\/api\/admin\/analytics\/cards$/, () => adminCards()],
  ["GET", /^\/api\/admin\/analytics\/channels$/, ({ query }) => {
    const from = text(query, "from") ?? today();
    const to = text(query, "to") ?? today();
    const messages = messagesBetween(store().chatbots, from, to);
    return {
      from, to,
      channels: Object.entries(CHANNEL_SHARE).map(([channel, share]) => ({ channel, messages: Math.round(messages * share) })),
    };
  }],
  ["GET", /^\/api\/admin\/analytics\/llm-health$/, () => llmHealth()],
  ["GET", /^\/api\/admin\/analytics\/trends$/, ({ query }) => platformTrends(query)],
  ["GET", /^\/api\/admin\/analytics\/token-usage\/models$/, ({ query }) => modelTokens(query)],
  ["GET", /^\/api\/admin\/analytics\/top-users$/, ({ query }) => {
    const limit = Number(text(query, "limit") ?? 10);
    return {
      from: text(query, "from"),
      to: text(query, "to"),
      users: usageByUser({ ...query, userIds: undefined })
        .filter((u) => u.tokens > 0)
        .sort((a, b) => b.tokens - a.tokens)
        .slice(0, limit)
        .map((u) => ({ ...u, inputTokens: Math.round(u.tokens * 0.7), outputTokens: Math.round(u.tokens * 0.3) })),
    };
  }],
  ["GET", /^\/api\/admin\/analytics\/users$/, ({ query }) => ({
    from: text(query, "from"), to: text(query, "to"), users: usageByUser(query),
  })],
  ["GET", /^\/api\/admin\/analytics\/chatbots$/, ({ query }) => {
    const from = text(query, "from") ?? today();
    const to = text(query, "to") ?? today();
    const ownerId = text(query, "ownerId");
    return {
      from, to,
      chatbots: store().chatbots
        .filter((b) => !ownerId || b.ownerId === ownerId)
        .map((b) => ({ chatbotId: b.detail.id, messages: messagesBetween([b], from, to) })),
    };
  }],
  ["GET", /^\/api\/admin\/chat\/sessions\/live$/, () => liveSessions()],
  ["GET", /^\/api\/admin\/audit-logs$/, ({ query }) => {
    const adminId = text(query, "adminId");
    const action = text(query, "action");
    const targetType = text(query, "targetType");
    const from = text(query, "from");
    const to = text(query, "to");
    return paged(
      store().auditLog.filter((e) =>
        (!adminId || e.adminId === adminId) &&
        (!action || e.action === action) &&
        (!targetType || e.targetType === targetType) &&
        (!from || e.createdAt >= from) &&
        (!to || e.createdAt < to)),
      query,
    );
  }],

  // Guests (public link and widget)
  ["POST", new RegExp(`^/public/chat/${ID}/sessions$`), ({ match, body }) => {
    const bot = guestBot(decodeURIComponent(match[0]));
    return {
      sessionId: crypto.randomUUID(),
      guestId: typeof body.guestId === "string" ? body.guestId : crypto.randomUUID(),
      starterQuestions: bot.starters.map((s) => s.text),
      chatbotName: bot.detail.name,
    };
  }],
  ["POST", new RegExp(`^/public/chat/${ID}/messages/${ID}/feedback$`), () => undefined],
  ["POST", new RegExp(`^/public/chat/${ID}/messages/${ID}/reports$`), ({ match, body }) => {
    const bot = guestBot(decodeURIComponent(match[0]));
    const report = {
      reportId: crypto.randomUUID(),
      chatbotId: bot.detail.id,
      messageId: decodeURIComponent(match[1]),
      type: body.type === "UNHELPFUL" ? "UNHELPFUL" as const : "INACCURATE" as const,
      status: "OPEN" as const,
      channelType: "PUBLIC_LINK" as const,
      question: "(mock) question",
      answer: "(mock) answer",
      comment: typeof body.comment === "string" ? body.comment : null,
      sources: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    store().reports.unshift(report);
    return report;
  }],
];

function route(method: string, path: string) {
  for (const [routeMethod, pattern, handler] of routes) {
    if (routeMethod !== method) continue;
    const found = pattern.exec(path);
    if (found) return { handler, match: found.slice(1) };
  }
  console.warn(`[mock-api] no mock for ${method} ${path}`);
  return fail("NOT_FOUND", 404);
}

// What lib/api.ts calls -------------------------------------------------------

/** A JSON call. Returns what the Gateway would return, or throws ApiError. */
export async function mockRequest(method: string, path: string, body: unknown, query: Query = {}) {
  await sleep(80); // A small wait, so loading states still show.
  const userId = await readCurrentUser();
  const { handler, match } = route(method, path);
  currentUserId = userId;
  const result = handler({
    match,
    query,
    // An upload keeps its FormData; JSON bodies are read as objects.
    body: (body instanceof FormData ? body : (body ?? {})) as Body,
  });
  // A copy, so a screen never holds the store's own objects.
  return result === undefined ? undefined : structuredCloneSafe(result);
}

function structuredCloneSafe(value: unknown) {
  return value instanceof FormData ? value : JSON.parse(JSON.stringify(value));
}

/** The Playground and guest answers, streamed. */
export async function mockStream(path: string, body: unknown, signal?: AbortSignal) {
  const input = (body ?? {}) as Body;
  const question = String(input.question ?? "");
  currentUserId = await readCurrentUser();
  if (path === "/api/chat/playground") {
    const bot = findBot(String(input.chatbotId ?? ""));
    if (bot.detail.status === "DRAFT" || bot.detail.status === "DISABLED") {
      fail("PLAYGROUND_NOT_AVAILABLE", 409);
    }
    return answerStream(bot, question, String(input.sessionId ?? crypto.randomUUID()), signal);
  }
  const guest = new RegExp(`^/public/chat/${ID}/messages$`).exec(path);
  if (guest) {
    const bot = guestBot(decodeURIComponent(guest[1]));
    return answerStream(bot, question, String(input.sessionId ?? ""), signal);
  }
  console.warn(`[mock-api] no mock stream for POST ${path}`);
  return fail("NOT_FOUND", 404);
}

/** Files (photos, documents) are not mocked: every one answers "not found". */
export async function mockFileOrRedirect(): Promise<never> {
  fail("NOT_FOUND", 404);
}
