"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ListBox, Select } from "@heroui/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MODEL_ID_MAX,
  MODEL_NAME_MAX,
  MODEL_TYPE_LABEL,
  MODEL_TYPES,
  MODELS_COPY,
} from "@/constants/models";
import { buttonStyles, inputStyles } from "@/features/account/styles";
import { cn } from "@/lib/utils";
import type { ModelActionResult } from "@/actions/model.action";
import { addModelSchema, type AddModelValues } from "../schemas";
import { ModelModal, ModelModalHeader } from "./model-modal";

type AddModelModalProps = {
  open: boolean;
  /** Display names already in the list. */
  takenNames: string[];
  /** Saves the model. The form shows the error when the result has one. */
  onAdd: (values: AddModelValues) => Promise<ModelActionResult>;
  onClose: () => void;
};

/** Pop-up to register a model that already runs on the platform server. */
export function AddModelModal({ open, onClose, ...rest }: AddModelModalProps) {
  return (
    <ModelModal open={open} onClose={onClose}>
      <AddModelForm onClose={onClose} {...rest} />
    </ModelModal>
  );
}

/** Small mono "required" after a label. */
function RequiredTag() {
  return (
    <span className="text-c1 text-ink-muted ml-1.5 font-mono font-normal">
      required
    </span>
  );
}

function AddModelForm({
  takenNames,
  onAdd,
  onClose,
}: Omit<AddModelModalProps, "open">) {
  const schema = useMemo(() => addModelSchema(takenNames), [takenNames]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AddModelValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "CHAT", modelId: "" },
  });

  async function submit(values: AddModelValues) {
    const { errorCode, status } = await onAdd(values);
    if (!errorCode) return;
    if (errorCode === "MODEL_TEST_UNAVAILABLE") {
      // The fields are fine: the AI service that tests the model is down.
      setError("root", { message: MODELS_COPY.modelTestUnavailable });
    } else if (status === 409) {
      setError("modelId", { message: MODELS_COPY.modelIdTaken });
    } else if (status === 404) {
      // The platform server has no model with this ID and type.
      // Type and model ID both turn red: the ID may be right but the type wrong.
      setError("type", { message: "" });
      setError("modelId", { message: MODELS_COPY.modelNotFound });
    } else {
      setError("root", {
        message: status === 401 ? MODELS_COPY.signedOut : MODELS_COPY.saveFailed,
      });
    }
  }

  const typeInvalid = Boolean(errors.type);

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-5"
    >
      <ModelModalHeader
        title="Add model"
        description="Register a model that is already running on the platform server. No API key is stored or required."
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="model-name">
          Display name
          <RequiredTag />
        </Label>
        <Input
          id="model-name"
          maxLength={MODEL_NAME_MAX}
          placeholder="e.g. Llama 3.2 3B"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "model-name-error" : undefined}
          className={inputStyles}
          {...register("name")}
        />
        {errors.name && (
          <p id="model-name-error" className="text-p4 text-danger-text">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label id="model-type-label">Type</Label>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select
                aria-labelledby="model-type-label"
                selectedKey={field.value}
                onSelectionChange={(key) => {
                  if (key === null) return;
                  field.onChange(String(key));
                  // A new type may fix "model not found", so both red fields clear.
                  clearErrors(["type", "modelId"]);
                }}
              >
                <Select.Trigger
                  className={cn(
                    "rounded-input bg-card text-p1 text-ink hover:border-line-strong data-[open=true]:border-line-strong flex h-12 items-center gap-2 border px-4 shadow-none ring-0 transition-colors",
                    typeInvalid ? "border-danger-text" : "border-line",
                  )}
                >
                  <Select.Value className="text-p1 text-ink flex-1 truncate text-left" />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover className="rounded-small border-line bg-card shadow-elevated border p-1.5">
                  <ListBox>
                    {MODEL_TYPES.map((type) => (
                      <ListBox.Item
                        key={type}
                        id={type}
                        textValue={MODEL_TYPE_LABEL[type]}
                        className="rounded-small text-p3 text-ink-body data-[hovered=true]:bg-subtle data-[focused=true]:bg-subtle data-[selected=true]:bg-subtle data-[selected=true]:text-ink px-3 py-2.5"
                      >
                        {MODEL_TYPE_LABEL[type]}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            )}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="model-id">
            Model ID
            <RequiredTag />
          </Label>
          <Input
            id="model-id"
            maxLength={MODEL_ID_MAX}
            placeholder="e.g. llama3.2:3b"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.modelId)}
            aria-describedby={errors.modelId ? "model-id-error" : undefined}
            className={inputStyles}
            {...register("modelId", {
              // A new ID clears the "not found" red on the type too.
              onChange: () => clearErrors("type"),
            })}
          />
        </div>
      </div>

      {errors.modelId && (
        <p id="model-id-error" role="alert" className="text-p4 text-danger-text -mt-2">
          {errors.modelId.message}
        </p>
      )}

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
          className={cn(buttonStyles.primary, "h-11 px-6")}
        >
          {isSubmitting ? "Adding…" : "Add model"}
        </Button>
      </div>
    </form>
  );
}
