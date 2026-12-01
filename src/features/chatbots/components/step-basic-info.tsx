"use client";

import { Info } from "lucide-react";
import { FormField, LockedNote } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BOT_DESCRIPTION_MAX,
  BOT_NAME_MAX,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import type { BasicInfoValues } from "@/features/configuration/schemas";

type StepBasicInfoProps = {
  values: BasicInfoValues;
  set: <K extends keyof BasicInfoValues>(
    key: K,
    value: BasicInfoValues[K],
  ) => void;
  errors: Partial<Record<keyof BasicInfoValues, string | undefined>>;
  /** Called when the owner leaves the name box, so it can report an empty name. */
  onNameBlur: () => void;
};

/** Step 1: the name guests see, and an optional description. */
export function StepBasicInfo({
  values,
  set,
  errors,
  onNameBlur,
}: StepBasicInfoProps) {
  const t = useTranslations("chatbots.wizard");

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h2 className="text-h4 text-ink">{t("steps.basicTitle")}</h2>
        <p className="text-p3 text-ink-secondary mt-1">{t("basic.intro")}</p>
      </header>

      <FormField
        htmlFor="bot-name"
        label={t("basic.nameLabel")}
        hint={t("basic.nameHint", { max: BOT_NAME_MAX })}
        error={errors.name}
        counter={`${values.name.length}/${BOT_NAME_MAX}`}
        counterOver={values.name.length > BOT_NAME_MAX}
      >
        <Input
          id="bot-name"
          maxLength={BOT_NAME_MAX}
          value={values.name}
          placeholder={t("basic.namePlaceholder")}
          autoComplete="off"
          aria-invalid={Boolean(errors.name)}
          // A symbol stays in the box, and the error under it says why it
          // is not allowed. Removing it silently confused people.
          onChange={(event) => set("name", event.target.value)}
          onBlur={onNameBlur}
          className="rounded-input border-line bg-card text-p3 text-ink focus-visible:border-accent focus-visible:ring-accent/30 aria-invalid:border-danger h-12"
        />
      </FormField>

      <FormField
        htmlFor="bot-description"
        label={t("basic.descriptionLabel")}
        hint={t("basic.descriptionHint", { max: BOT_DESCRIPTION_MAX })}
        error={errors.description}
        counter={`${values.description.length}/${BOT_DESCRIPTION_MAX}`}
        counterOver={values.description.length > BOT_DESCRIPTION_MAX}
      >
        <Textarea
          id="bot-description"
          rows={3}
          maxLength={BOT_DESCRIPTION_MAX}
          value={values.description}
          placeholder={t("basic.descriptionPlaceholder")}
          aria-invalid={Boolean(errors.description)}
          onChange={(event) => set("description", event.target.value)}
        />
      </FormField>

      <LockedNote icon={<Info className="size-4" aria-hidden />}>
        {t("basic.draftNote")}
      </LockedNote>
    </div>
  );
}
