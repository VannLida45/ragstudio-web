"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { NO_FALLBACK } from "@/constants/models";
import { buttonStyles } from "@/features/account/styles";
import { cn } from "@/lib/utils";
import { formatTokens } from "../format";
import type { AdminModel, PlatformDefaults } from "../types";
import { ModelModal, ModelModalHeader } from "./model-modal";

/** Which platform default the pop-up changes. */
export type DefaultSlot = keyof PlatformDefaults;

const copy: Record<
  DefaultSlot,
  {
    title: string;
    description: string;
    confirm: string;
    current: string;
    /** Text under a disabled model. */
    disabledHint: string;
  }
> = {
  chatModelId: {
    title: "Set default chat model",
    description:
      "Used for new chatbots when the owner does not choose a model. Existing chatbots keep their model.",
    confirm: "Set as default",
    current: "Current default",
    disabledHint: "enable it first to choose it",
  },
  embeddingModelId: {
    title: "Set default embedding model",
    description:
      "Used for new chatbots when the owner does not choose. Existing chatbots keep their embedding model.",
    confirm: "Set as default",
    current: "Current default",
    disabledHint: "enable it first to choose it",
  },
  fallbackModelId: {
    title: "Switch system fallback LLM",
    description: "Used automatically when a chatbot's chat model is down.",
    confirm: "Switch fallback",
    current: "Current system fallback",
    disabledHint: "enable it in Models first",
  },
};

type ChooseDefaultModalProps = {
  /** The pop-up is open while this is set. */
  slot: DefaultSlot | null;
  models: AdminModel[];
  defaults: PlatformDefaults;
  /** `modelId` is "" when the admin picks "No fallback model". */
  onConfirm: (slot: DefaultSlot, modelId: string) => void;
  onClose: () => void;
};

/** Pop-up with a radio list to pick the default chat, default embedding or fallback model. */
export function ChooseDefaultModal({
  slot,
  onClose,
  ...rest
}: ChooseDefaultModalProps) {
  return (
    <ModelModal open={slot !== null} onClose={onClose}>
      {slot && <ChooseDefaultForm slot={slot} onClose={onClose} {...rest} />}
    </ModelModal>
  );
}

function ChooseDefaultForm({
  slot,
  models,
  defaults,
  onConfirm,
  onClose,
}: Omit<ChooseDefaultModalProps, "slot"> & { slot: DefaultSlot }) {
  const isFallback = slot === "fallbackModelId";
  // No fallback set: the "No fallback model" choice is the current one.
  const currentId = defaults[slot] || (isFallback ? NO_FALLBACK.value : "");
  // The current model starts selected, so the admin can see which one it is.
  const [selected, setSelected] = useState<string>(currentId);
  const [error, setError] = useState<string>();
  const errorId = useId();
  const text = copy[slot];
  const type = slot === "embeddingModelId" ? "EMBEDDING" : "CHAT";

  // Current model first, then the others, disabled ones last.
  const options = models
    .filter((model) => model.type === type)
    .sort(
      (a, b) =>
        Number(b.id === currentId) - Number(a.id === currentId) ||
        Number(a.status === "DISABLED") - Number(b.status === "DISABLED"),
    );

  /** Grey line under the model name. */
  function describe(model: AdminModel) {
    if (model.status === "DISABLED") return `Disabled · ${text.disabledHint}`;
    const role =
      model.id === currentId
        ? text.current
        : slot === "fallbackModelId" && model.id === defaults.chatModelId
          ? "Default chat model"
          : slot === "chatModelId" && model.id === defaults.fallbackModelId
            ? "System fallback"
            : "Enabled";
    return `${role} · operational · ${formatTokens(model.contextTokens)}`;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isFallback && selected === NO_FALLBACK.value) {
      onConfirm(slot, "");
      return;
    }
    const model = models.find((m) => m.id === selected);
    if (!model) return;

    // The default chat model and the system fallback must be two different models.
    if (slot === "fallbackModelId" && model.id === defaults.chatModelId) {
      setError(
        `Choose a different model. ${model.name} is already the default chat model, so it can't also be the system fallback.`,
      );
      return;
    }
    if (slot === "chatModelId" && model.id === defaults.fallbackModelId) {
      setError(
        `Choose a different model. ${model.name} is already the system fallback, so it can't also be the default chat model. To swap them, set the system fallback to "${NO_FALLBACK.label}" first.`,
      );
      return;
    }
    onConfirm(slot, model.id);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <ModelModalHeader title={text.title} description={text.description} />

      <RadioGroup
        aria-label={text.title}
        aria-describedby={error ? errorId : undefined}
        value={selected}
        onValueChange={(value) => {
          setSelected(value);
          setError(undefined);
        }}
      >
        {options.map((model) => {
          const disabled = model.status === "DISABLED";
          const checked = selected === model.id;
          return (
            <label
              key={model.id}
              className={cn(
                "rounded-small flex items-center gap-4 border px-4 py-3 transition-colors",
                disabled
                  ? "border-line bg-subtle cursor-not-allowed"
                  : "bg-card hover:border-line-strong cursor-pointer",
                checked ? "border-line-strong" : "border-line",
              )}
            >
              <RadioGroupItem value={model.id} disabled={disabled} />
              <span className="flex flex-col">
                <span
                  className={cn(
                    "text-p4 font-bold",
                    disabled ? "text-ink-muted" : "text-ink",
                  )}
                >
                  {model.name}
                </span>
                <span
                  className={cn(
                    "text-c1",
                    disabled ? "text-ink-muted" : "text-ink-secondary",
                  )}
                >
                  {describe(model)}
                </span>
              </span>
            </label>
          );
        })}

        {isFallback && (
          <label
            className={cn(
              "rounded-small bg-card hover:border-line-strong flex cursor-pointer items-center gap-4 border px-4 py-3 transition-colors",
              selected === NO_FALLBACK.value ? "border-line-strong" : "border-line",
            )}
          >
            <RadioGroupItem value={NO_FALLBACK.value} />
            <span className="flex flex-col">
              <span className="text-p4 text-ink font-bold">{NO_FALLBACK.label}</span>
              <span className="text-c1 text-ink-secondary">
                {currentId === NO_FALLBACK.value
                  ? `${text.current} · ${NO_FALLBACK.hint}`
                  : NO_FALLBACK.hint}
              </span>
            </span>
          </label>
        )}
      </RadioGroup>

      {error && (
        <p id={errorId} role="alert" className="text-p4 text-danger-text -mt-2">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          className={cn(buttonStyles.outline, "h-11 px-6")}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          // Nothing to save until a different model is picked.
          disabled={!selected || selected === currentId}
          className={cn(buttonStyles.primary, "h-11 px-6")}
        >
          {text.confirm}
        </Button>
      </div>
    </form>
  );
}
