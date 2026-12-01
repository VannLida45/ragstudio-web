// Types for an appeal against a disabled chatbot.

import type { ChatbotStatus } from "@/constants/chatbot";

/** Where an appeal is in its review. */
export type AppealStatus = "PENDING" | "APPROVED" | "REJECTED";

/**
 * One appeal the owner sent about one chatbot, mapped from AppealResponse.
 * The "Appeal ID" row (e.g. "#APL-1042") has no API field yet, so it is not here.
 */
export type Appeal = {
  id: string;
  chatbotId: string;
  status: AppealStatus;
  /** What the owner wrote. Max APPEAL_MESSAGE_MAX characters. */
  message: string;
  /** API: createdAt. */
  submittedAt: string;
  /** API: decidedAt. null while the appeal is PENDING. */
  reviewedAt: string | null;
  /** API: decisionReason. Required when the appeal is REJECTED. */
  rejectionReason: string | null;
};

/**
 * Why, when and by whom the chatbot was disabled, from the chatbot's
 * `disabledReason`, `disabledAt` and `disabledByName`.
 */
export type DisableRecord = {
  reason: string;
  /** When it was disabled, UTC. Null when the API has no date. */
  at: string | null;
  /** Name of the admin who disabled it. Null when the API has no name. */
  byName: string | null;
};

/** The two answers an admin can give to a PENDING appeal. */
export type AppealDecisionKind = "approve" | "reject";

/** The admin's decision on an appeal. Null while the appeal is PENDING. */
export type AppealDecision = {
  /** Name of the admin who decided. Null when it could not be loaded. */
  by: string | null;
  /** When it was decided, UTC. */
  at: string;
  /** What the admin wrote. Optional on approve, required on reject. */
  note: string | null;
};

/**
 * One row of the admin appeal list, with everything the detail drawer shows.
 * It is joined from GET /api/admin/appeals and GET /api/admin/users?ids=.
 * The owner screens use `Appeal` instead: they already know their chatbot.
 */
export type AdminAppeal = {
  id: string;
  status: AppealStatus;
  chatbot: {
    id: string;
    name: string;
    /** DISABLED while the appeal waits, PAUSED once it is approved. */
    status: ChatbotStatus;
  };
  /** Null when the owner could not be loaded. */
  owner: { name: string; email: string } | null;
  /** What the owner wrote. */
  message: string;
  /** When the owner sent it, UTC. */
  submittedAt: string;
  /** Why an admin disabled the chatbot in the first place. */
  disableReason: string | null;
  decision: AppealDecision | null;
};

// API shapes (chatbot Swagger) ----------------------------------------------------

/** One row of GET /api/chatbots/{id}/appeals, and the answer of POST. */
export type ApiAppeal = {
  id: string;
  chatbotId: string;
  ownerId: string;
  message: string;
  status: AppealStatus;
  decisionReason: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
};

/** One row of GET /api/admin/appeals, and GET /api/admin/appeals/{id}. */
export type ApiAdminAppeal = {
  id: string;
  chatbotId: string;
  chatbotName: string;
  chatbotStatus: ChatbotStatus;
  chatbotDisabledReason: string | null;
  ownerId: string;
  message: string;
  status: AppealStatus;
  decisionReason: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
};

export type ApiAdminAppealPage = {
  items: ApiAdminAppeal[];
  page: number;
  size: number;
  totalItems: number;
};

/** One page of the admin appeal table. */
export type AdminAppealPage = {
  appeals: AdminAppeal[];
  totalItems: number;
};

/** The three numbers above the table. Null when that call failed. */
export type AppealCounts = {
  pending: number | null;
  approvedThisMonth: number | null;
  rejectedThisMonth: number | null;
};
