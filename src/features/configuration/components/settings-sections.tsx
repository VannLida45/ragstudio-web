"use client";

import { Lock } from "lucide-react";
import {
  FieldSection,
  FormField,
  LockedNote,
} from "@/components/ui/form-field";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOM_TONE_MAX, SYSTEM_INSTRUCTIONS_MAX } from "@/constants/chatbot";
import {
  ANSWER_FORMAT_VALUES,
  ANSWER_LANGUAGE_VALUES,
  ANSWER_LENGTH_VALUES,
  SOURCE_VISIBILITY_VALUES,
  TONE_PRESET_VALUES,
} from "@/constants/configuration";
import { useTranslations } from "@/i18n/client";
import type { LlmModel } from "@/types/chatbot";
import type { ConfigValues } from "../schemas";
import { StarterQuestionsField } from "./starter-questions-field";

export type SectionProps = {
  values: ConfigValues;
  /** Updates one field. */
  set: <K extends keyof ConfigValues>(key: K, value: ConfigValues[K]) => void;
  errors: Partial<Record<keyof ConfigValues, string>>;
  chatModels: LlmModel[];
  embeddingModels: LlmModel[];
  /**
   * "create" lets the owner pick the embedding model.
   * "edit" shows it read-only, because it can never be changed.
   */
  mode: "create" | "edit";
};

function modelOptions(models: LlmModel[]) {
  return models.map((model) => ({
    value: model.id,
    label: model.label,
  }));
}

/** Chat model, and the embedding model (locked once the chatbot exists). */
export function ModelsSection({
  values,
  set,
  errors,
  chatModels,
  embeddingModels,
  mode,
}: SectionProps) {
  const t = useTranslations("configuration.models");
  // An id means nothing to the owner, so an unknown model says so instead.
  const embeddingLabel =
    embeddingModels.find((model) => model.id === values.embeddingModelId)
      ?.label ?? t("notAvailable");

  return (
    <FieldSection title={t("title")}>
      <FormField
        label={t("chatModel")}
        required
        hint={t("chatModelHint")}
        error={errors.chatModelId}
      >
        <Select
          label={t("chatModel")}
          options={modelOptions(chatModels)}
          value={values.chatModelId}
          onChange={(value) => set("chatModelId", value)}
        />
      </FormField>

      <FormField
        label={t("embeddingModel")}
        required={mode === "create"}
        error={errors.embeddingModelId}
      >
        {mode === "create" ? (
          <Select
            label={t("embeddingModel")}
            options={modelOptions(embeddingModels)}
            value={values.embeddingModelId}
            onChange={(value) => set("embeddingModelId", value)}
          />
        ) : (
          <p className="rounded-small border-line bg-disabled text-p3 text-ink-secondary flex h-12 items-center border px-4">
            {embeddingLabel}
          </p>
        )}
      </FormField>

      <LockedNote tone="warning" icon={<Lock className="size-4" aria-hidden />}>
        {t("embeddingLocked")}
      </LockedNote>
    </FieldSection>
  );
}

/** System instructions and the tone of the answers. */
export function BehaviorSection({ values, set, errors }: SectionProps) {
  const t = useTranslations("configuration.behavior");
  const tOptions = useTranslations("configuration.options");

  return (
    <FieldSection title={t("title")}>
      <FormField
        htmlFor="system-instructions"
        label={t("systemInstructions")}
        hint={t("systemInstructionsHint")}
        error={errors.systemInstructions}
      >
        <Textarea
          id="system-instructions"
          rows={4}
          maxLength={SYSTEM_INSTRUCTIONS_MAX}
          value={values.systemInstructions}
          placeholder={t("systemInstructionsPlaceholder")}
          onChange={(event) => set("systemInstructions", event.target.value)}
        />
      </FormField>

      <FormField label={t("tonePreset")}>
        <Segmented
          label={t("tonePreset")}
          options={TONE_PRESET_VALUES.map((value) => ({
            value,
            label: tOptions(`tone.${value}`),
          }))}
          value={values.tonePreset}
          onValueChange={(value) => set("tonePreset", value)}
          className="w-fit"
        />
      </FormField>

      {values.tonePreset === "CUSTOM" && (
        <FormField
          htmlFor="custom-tone"
          label={t("customTone")}
          required
          counter={`${values.customTone.length}/${CUSTOM_TONE_MAX}`}
          counterOver={values.customTone.length > CUSTOM_TONE_MAX}
          error={errors.customTone}
        >
          <Textarea
            id="custom-tone"
            rows={3}
            maxLength={CUSTOM_TONE_MAX}
            value={values.customTone}
            placeholder={t("customTonePlaceholder")}
            onChange={(event) => set("customTone", event.target.value)}
          />
        </FormField>
      )}
    </FieldSection>
  );
}

/** Answer length, formatting, language, starter questions, source visibility. */
export function AnswerBehaviorSection({ values, set, errors }: SectionProps) {
  const t = useTranslations("configuration.answer");
  const tOptions = useTranslations("configuration.options");

  return (
    <FieldSection title={t("title")}>
      <div className="flex flex-wrap gap-8">
        <FormField label={t("answerLength")}>
          <Segmented
            label={t("answerLength")}
            options={ANSWER_LENGTH_VALUES.map((value) => ({
              value,
              label: tOptions(`answerLength.${value}`),
            }))}
            value={values.answerLength}
            onValueChange={(value) => set("answerLength", value)}
          />
        </FormField>

        <FormField label={t("formatting")}>
          <Segmented
            label={t("formatting")}
            options={ANSWER_FORMAT_VALUES.map((value) => ({
              value,
              label: tOptions(`answerFormat.${value}`),
            }))}
            value={values.answerFormat}
            onValueChange={(value) => set("answerFormat", value)}
          />
        </FormField>
      </div>

      <FormField
        label={t("language")}
        hint={t("languageHint")}
        error={errors.language}
      >
        <Select
          label={t("language")}
          options={ANSWER_LANGUAGE_VALUES.map((value) => ({
            value,
            label: tOptions(`language.${value}`),
          }))}
          value={values.language}
          onChange={(value) =>
            set("language", value as ConfigValues["language"])
          }
        />
      </FormField>

      <StarterQuestionsField
        value={values.starterQuestions}
        onChange={(next) => set("starterQuestions", next)}
      />

      <FormField
        label={t("sourceVisibility")}
        hint={t("sourceVisibilityHint")}
      >
        <Segmented
          label={t("sourceVisibility")}
          options={SOURCE_VISIBILITY_VALUES.map((value) => ({
            value,
            label: tOptions(`sourceVisibility.${value}`),
          }))}
          value={values.sourceVisibility}
          onValueChange={(value) => set("sourceVisibility", value)}
          className="w-fit"
        />
      </FormField>
    </FieldSection>
  );
}
