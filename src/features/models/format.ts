// Text helpers for the admin models page.

import type { ModelRole } from "@/constants/models";
import type { AdminModel, PlatformDefaults } from "./types";

/** The platform role of a model, or null when it has none. */
export function modelRole(
  model: AdminModel,
  defaults: PlatformDefaults,
): ModelRole | null {
  if (model.id === defaults.chatModelId) return "DEFAULT_CHAT";
  if (model.id === defaults.embeddingModelId) return "DEFAULT_EMBEDDING";
  if (model.id === defaults.fallbackModelId) return "SYSTEM_FALLBACK";
  return null;
}

export function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

/** "128,000 tokens" */
export function formatTokens(tokens: number) {
  return `${formatCount(tokens)} tokens`;
}

/** "Local · chat" */
export function modelSource(model: AdminModel) {
  return `Local · ${model.type.toLowerCase()}`;
}

/** First letter of the first and the last word: "Gemma 2 9B" → "G9". */
export function modelInitials(name: string) {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** "used by 1 chatbot" / "used by 314 chatbots" */
export function formatChatbotCount(count: number) {
  return `${formatCount(count)} ${count === 1 ? "chatbot" : "chatbots"}`;
}
