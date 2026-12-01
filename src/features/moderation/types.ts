// Shapes of the data on the admin "Moderation" pages.
// They follow the chat, chatbot and account Swagger.

import type { ChatbotStatus } from "@/constants/chatbot";
import type {
  MODERATION_FILTER_ALL,
  ModerationSort,
} from "@/constants/moderation";
import type { ReportReason } from "@/constants/reports";

export type ChatbotOwner = {
  name: string;
  email: string;
};

// API shapes ---------------------------------------------------------------------

export type ApiChannel = "PUBLIC_LINK" | "WIDGET" | "TELEGRAM";

/** One row of GET /api/admin/moderation/chatbots: a chatbot with at least one OPEN report. */
export type ApiReportedChatbot = {
  chatbotId: string;
  openReports: number;
  lastReportAt: string;
};

export type ApiReportedChatbotPage = {
  items: ApiReportedChatbot[];
  page: number;
  size: number;
  /** The number of reported chatbots. */
  totalItems: number;
};

/** One row of GET /api/admin/chatbots, and GET /api/admin/chatbots/{id}. */
export type ApiAdminChatbot = {
  id: string;
  ownerId: string;
  name: string;
  status: ChatbotStatus;
  channels: ApiChannel[];
  disabledReason: string | null;
  disabledAt: string | null;
};

export type ApiAdminChatbotPage = {
  items: ApiAdminChatbot[];
  totalItems: number;
};

/** The fields of GET /api/admin/users rows this screen uses. */
export type ApiOwner = {
  userId: string;
  email: string;
  fullName: string | null;
  status: string;
};

/** One source of a reported answer. There is no file type; the page is inside `locationLabel`. */
export type ApiReportSource = {
  markerNo: number;
  documentId: string;
  documentName: string;
  snippet: string;
  locationLabel: string | null;
  chunkId: string;
};

/** One row of GET /api/admin/moderation/reports. */
export type ApiReport = {
  reportId: string;
  chatbotId: string;
  messageId: string;
  type: ReportReason;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  channelType: "PLAYGROUND" | ApiChannel;
  question: string;
  answer: string;
  comment: string | null;
  sources: ApiReportSource[] | null;
  createdAt: string;
  resolvedAt: string | null;
};

export type ApiReportPage = {
  items: ApiReport[];
  totalItems: number;
};

// Screen shapes ------------------------------------------------------------------

/** One row of the Moderation table, joined from the three services. */
export type ReportedChatbotRow = {
  id: string;
  openReports: number;
  lastReportAt: string;
  /** Null when the chatbot or its owner could not be loaded. */
  name: string | null;
  status: ChatbotStatus | null;
  channels: ApiChannel[];
  owner: ChatbotOwner | null;
};

export type ReportedChatbotsData = {
  rows: ReportedChatbotRow[];
  totalItems: number;
};

/** Query sent to GET /api/admin/moderation/chatbots. */
/** A chatbot status, or MODERATION_FILTER_ALL for every status. */
export type ModerationStatusFilter = ChatbotStatus | typeof MODERATION_FILTER_ALL;

export type ModerationQuery = {
  sort: ModerationSort;
  status: ModerationStatusFilter;
  page: number;
};

/** The three numbers above the table. Null when that call failed. */
export type ModerationSummary = {
  openReports: number | null;
  reportedChatbots: number | null;
  disabledChatbots: number | null;
};

/** Everything the review page shows. */
export type ModerationReview = {
  chatbot: ApiAdminChatbot;
  /** Null when the owner could not be loaded. */
  owner: (ChatbotOwner & { suspended: boolean }) | null;
  /** Open reports, newest first. Null when they could not be loaded. */
  reports: ApiReport[] | null;
  openReports: number | null;
};
