"use client";

import { useState } from "react";
import {
  removeFallbackAction,
  setDefaultModelAction,
  type ModelActionResult,
} from "@/actions/model.action";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import {
  LLM_HEALTH_TONE,
  LLM_MODEL_STATUS,
  MONITORING_COPY,
} from "@/constants/admin-analytics";
import { MODEL_ERROR_COPY, MODELS_COPY } from "@/constants/models";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { ChooseDefaultModal } from "@/features/models/components/choose-default-modal";
import type { AdminModel, PlatformDefaults } from "@/features/models/types";
import { formatLatency } from "../format";
import type { LlmHealth } from "../types";

/** The platform roles shown on this card, in order. */
const ROLES: { label: string; slot: keyof PlatformDefaults }[] = [
  { label: "Default chat", slot: "chatModelId" },
  { label: "System fallback", slot: "fallbackModelId" },
  { label: "Embedding", slot: "embeddingModelId" },
];

function errorText({ errorCode, status }: ModelActionResult) {
  return status === 401
    ? MODELS_COPY.signedOut
    : (MODEL_ERROR_COPY[errorCode ?? ""] ?? MODELS_COPY.saveFailed);
}

/**
 * Health of the LLM server and of the default, fallback and embedding models.
 * The server status comes from GET /api/admin/analytics/llm-health and the
 * model names from GET /api/admin/models. Each is null when its call failed.
 */
export function LlmStatusCard({
  llm,
  models,
  defaults,
}: {
  llm: LlmHealth | null;
  models: AdminModel[] | null;
  defaults: PlatformDefaults;
}) {
  const [switching, setSwitching] = useState(false);
  const toast = useAccountToast();

  const rows = ROLES.map(({ label, slot }) => ({
    label,
    // A model the health check does not list has no row data.
    health: llm?.models?.find((model) => model.modelId === defaults[slot]) ?? null,
    // An empty id means no model holds this role.
    name: models
      ? (models.find((model) => model.id === defaults[slot])?.name ?? "No model")
      : "—",
  }));

  async function switchFallback(modelId: string) {
    setSwitching(false);
    // An empty id is "No fallback model": the current fallback stops being one.
    const result = modelId
      ? await setDefaultModelAction("fallbackModelId", modelId)
      : await removeFallbackAction(defaults.fallbackModelId);
    if (result.errorCode) {
      toast.show({
        tone: "danger",
        title: MODELS_COPY.saveFailedTitle,
        description: errorText(result),
      });
      return;
    }
    if (!modelId) {
      toast.show({
        tone: "success",
        title: "System fallback removed",
        description: "No model is the system fallback now.",
      });
      return;
    }
    const name = models?.find((model) => model.id === modelId)?.name ?? "";
    toast.show({
      tone: "success",
      title: "System fallback switched",
      description: `${name} is now the system fallback.`,
    });
  }

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col border p-6">
      <h3 className="text-s1 text-ink">LLM service status</h3>
      <p className="text-p3 text-ink-secondary flex flex-wrap items-center gap-2">
        {llm ? (
          <>
            <span>{llm.server}</span>
            <StatusPill tone={LLM_HEALTH_TONE[llm.status] ?? "neutral"}>
              {llm.status}
            </StatusPill>
          </>
        ) : (
          <span className="text-danger-text">{MONITORING_COPY.loadFailed}</span>
        )}
        {llm?.modelsLoaded != null && (
          <span>
            · {llm.modelsLoaded} {llm.modelsLoaded === 1 ? "model" : "models"} loaded
          </span>
        )}
      </p>

      <ul className="mt-5 mb-5 flex flex-col gap-3">
        {rows.map((row) => (
          <li
            key={row.label}
            className="border-line rounded-small flex items-center justify-between gap-3 border px-4 py-3"
          >
            <div className="min-w-0">
              <p className="text-p4 text-ink">
                {row.name} · {row.label}
              </p>
              {row.health && (
                <p className="text-c1 text-ink-secondary">
                  Avg latency ·{" "}
                  {MONITORING_COPY.latencyWindows
                    .map(({ key, label }) => {
                      const ms = row.health?.avgLatency?.[key] ?? null;
                      return `${label} ${ms === null ? "—" : formatLatency(ms)}`;
                    })
                    .join(" · ")}
                </p>
              )}
            </div>
            {row.health ? (
              <StatusPill tone={LLM_MODEL_STATUS[row.health.status]?.tone ?? "neutral"}>
                {LLM_MODEL_STATUS[row.health.status]?.label ?? row.health.status}
              </StatusPill>
            ) : (
              <StatusPill tone="neutral">{MONITORING_COPY.noStatus}</StatusPill>
            )}
          </li>
        ))}
      </ul>
      {!models && (
        <p className="text-c1 text-danger-text mb-5">{MONITORING_COPY.loadFailed}</p>
      )}

      <Button
        type="button"
        variant="outline"
        className="rounded-pill text-btn-md mt-auto h-12 w-full"
        // Without the model list there is nothing to choose from.
        disabled={!models}
        onClick={() => setSwitching(true)}
      >
        Switch system fallback LLM
      </Button>

      {models && (
        <ChooseDefaultModal
          slot={switching ? "fallbackModelId" : null}
          models={models}
          defaults={defaults}
          onConfirm={(_, modelId) => switchFallback(modelId)}
          onClose={() => setSwitching(false)}
        />
      )}
      <AccountToast toast={toast.toast} onClose={toast.close} />
    </section>
  );
}
