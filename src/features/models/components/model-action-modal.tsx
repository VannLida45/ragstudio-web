"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Lock, Mail, MessageSquare, type LucideIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import {
  MODEL_AUDIT_ACTIONS,
  MODEL_REASON_MAX,
  MODELS_COPY,
} from "@/constants/models";
import { buttonStyles } from "@/features/account/styles";
import { cn } from "@/lib/utils";
import { formatChatbotCount } from "../format";
import { modelReasonSchema, type ModelReasonValues } from "../schemas";
import type { AdminModel } from "../types";
import { ModelBox, ModelModal, ModelModalHeader } from "./model-modal";

export type ModelAction = "disable" | "enable" | "remove";

type ModelActionModalProps = {
  /** The pop-up is open while this is set. */
  action: { type: ModelAction; model: AdminModel } | null;
  /** Name of the system fallback model, for the "switch to" line. "" when there is none. */
  fallbackName: string;
  /** Saves with the reason. Returns the error to show, or nothing when it worked. */
  onConfirm: (reason: string) => Promise<string | undefined>;
  onClose: () => void;
};

type Effect = { icon: LucideIcon; text: string };

/** What the action does, listed under the model box. */
function effectsFor(
  type: ModelAction,
  model: AdminModel,
  fallbackName: string,
): Effect[] {
  const audit: Effect = {
    icon: Mail,
    text: `The action is written to the audit log as ${MODEL_AUDIT_ACTIONS[type]}.`,
  };

  if (type === "enable") {
    return [
      {
        icon: Check,
        text: `${model.name} appears again in the model list for chatbot owners.`,
      },
      {
        icon: MessageSquare,
        text: "Existing chatbots keep their current model. Nothing changes until an owner switches.",
      },
      audit,
    ];
  }

  // The API does not send the count yet, so the lines say "chatbots" without a number.
  const using =
    model.chatbotCount === null
      ? "Chatbots on this model"
      : formatChatbotCount(model.chatbotCount);

  if (model.chatbotCount === 0) {
    return [
      { icon: Lock, text: "No chatbots use this model right now." },
      audit,
    ];
  }

  // Chatbots never switch embedding model (it is fixed at creation), so they keep it.
  const switchLine =
    model.type === "CHAT"
      ? fallbackName
        ? `${using} switch to the system fallback model, ${fallbackName}.`
        : `No system fallback is set. While chatbots use this model, it can't be ${type === "remove" ? "removed" : "disabled"}. Choose a fallback first.`
      : `${using} keep this embedding model. New chatbots can't pick it.`;

  return [
    { icon: Lock, text: switchLine },
    {
      icon: MessageSquare,
      text: "Owners of those chatbots are notified by email and push.",
    },
    audit,
  ];
}

const copy: Record<
  ModelAction,
  { title: (name: string) => string; description: string; confirm: string; pending: string }
> = {
  disable: {
    title: (name) => `Disable ${name}?`,
    description:
      "The model stays installed but is hidden from users and can't be picked for new chatbots. You can re-enable it anytime.",
    confirm: "Disable model",
    pending: "Disabling…",
  },
  enable: {
    title: (name) => `Enable ${name}?`,
    description:
      "The model becomes available again. Chatbot owners can select it for their chatbots.",
    confirm: "Enable model",
    pending: "Enabling…",
  },
  remove: {
    title: (name) => `Remove ${name}?`,
    description:
      "The model is removed from the platform and hidden from users. This cannot be undone.",
    confirm: "Remove model",
    pending: "Removing…",
  },
};

/** Confirm pop-up for Disable, Enable and Remove model, with the reason box. */
export function ModelActionModal({
  action,
  onClose,
  ...rest
}: ModelActionModalProps) {
  return (
    <ModelModal open={action !== null} onClose={onClose}>
      {action && (
        // A new key for each model and action, so the reason starts empty.
        <ModelActionForm
          key={`${action.type}-${action.model.id}`}
          action={action}
          onClose={onClose}
          {...rest}
        />
      )}
    </ModelModal>
  );
}

function ModelActionForm({
  action,
  fallbackName,
  onConfirm,
  onClose,
}: Omit<ModelActionModalProps, "action"> & {
  action: NonNullable<ModelActionModalProps["action"]>;
}) {
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ModelReasonValues>({
    resolver: zodResolver(modelReasonSchema),
    defaultValues: { reason: "" },
  });
  const reasonLength = watch("reason").length;
  const text = copy[action.type];

  async function submit({ reason }: ModelReasonValues) {
    const error = await onConfirm(reason);
    if (error) setError("root", { message: error });
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <ModelModalHeader
        title={text.title(action.model.name)}
        description={text.description}
      />

      <div className="flex flex-col gap-4">
        <ModelBox model={action.model} />
        <ul className="flex flex-col gap-3">
          {effectsFor(action.type, action.model, fallbackName).map(
            ({ icon: Icon, text: line }) => (
              <li key={line} className="text-p4 text-ink flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                {line}
              </li>
            ),
          )}
        </ul>
      </div>

      <FormField
        htmlFor="model-action-reason"
        label="Reason"
        required
        error={errors.reason?.message}
        counter={`${reasonLength}/${MODEL_REASON_MAX}`}
        counterOver={reasonLength > MODEL_REASON_MAX}
      >
        <Textarea
          id="model-action-reason"
          maxLength={MODEL_REASON_MAX}
          placeholder={MODELS_COPY.reasonPlaceholder}
          aria-invalid={Boolean(errors.reason)}
          className="text-p4 min-h-24 py-2"
          {...register("reason")}
        />
      </FormField>

      {errors.root && (
        <p role="alert" className="text-p4 text-danger-text -mt-2">
          {errors.root.message}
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
          disabled={isSubmitting}
          className={cn(
            action.type === "enable" ? buttonStyles.primary : buttonStyles.danger,
            "h-11 px-6",
          )}
        >
          {isSubmitting ? text.pending : text.confirm}
        </Button>
      </div>
    </form>
  );
}
