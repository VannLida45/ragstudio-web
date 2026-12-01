"use client";

import { ChevronDown, GripVertical, Lock, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldSection, FormField, LockedNote } from "@/components/ui/form-field";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { ADVANCED_RANGES, STARTER_QUESTIONS_MAX } from "@/constants/chatbot";
import {
  ANSWER_FORMAT_VALUES,
  ANSWER_LENGTH_VALUES,
  SOURCE_VISIBILITY_VALUES,
  TONE_PRESET_VALUES,
} from "@/constants/configuration";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";

// Loading screen for the Configuration tab. Same layout as ConfigurationForm:
// titles, labels, help text, empty field frames and buttons look real; the
// saved values inside the frames are grey lines. Everything is `inert`, so
// nothing can be typed or clicked until the form is ready.
// A client file only to read the text in the user's language.

/** Same frame as an Input (h-12) or a Textarea. */
function InputFrame({ tall = false }: { tall?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-input border-line bg-card flex w-full border px-4",
        tall ? "min-h-24 py-3.5" : "h-12 items-center",
      )}
    >
      <SkeletonBlock className="h-4 w-2/5" />
    </div>
  );
}

/** Same frame as a closed Select, with the picked value still loading. */
function SelectFrame({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "bg-card rounded-small shadow-subtle border-line flex h-12 w-full items-center gap-2 border px-4",
        className,
      )}
    >
      <span className="min-w-0 flex-1">
        <SkeletonBlock className="h-4 w-40 max-w-full" />
      </span>
      <ChevronDown aria-hidden className="size-4" />
    </div>
  );
}

/**
 * Same look as Segmented with its real options. Which one is picked comes
 * from the saved settings, so none is picked yet.
 */
function SegmentedFrame({ options }: { options: string[] }) {
  return (
    <div className="rounded-input border-line bg-card inline-flex h-10 w-fit items-center gap-1 border p-1">
      {options.map((label) => (
        <span
          key={label}
          className="rounded-small text-p4 text-ink-secondary flex h-full items-center px-3"
        >
          {label}
        </span>
      ))}
    </div>
  );
}

/** Same as NumberField: real label and help text, the saved number loading. */
function NumberFieldSkeleton({
  name,
}: {
  name: keyof typeof ADVANCED_RANGES;
}) {
  const t = useTranslations("configuration.advanced");
  const { min, max } = ADVANCED_RANGES[name];
  return (
    <FormField label={t(name)} hint={`${t(`${name}Hint`)} ${min}–${max}.`}>
      <InputFrame />
    </FormField>
  );
}

export function ConfigurationSkeleton() {
  const t = useTranslations("configuration");
  const tCommon = useTranslations("common");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      aria-busy="true"
      className="@5xl:grid-cols-3 grid gap-6"
    >
      <div
        inert
        className="rounded-card border-line bg-card shadow-subtle @container @5xl:col-span-2 border p-7"
      >
        <header className="border-line border-b pb-6">
          <h2 className="text-h4 text-ink">{t("form.title")}</h2>
          <p className="text-p3 text-ink-secondary mt-1">
            {t("form.description")}
          </p>
        </header>

        <div className="flex flex-col gap-8 py-8">
          <FieldSection title={t("models.title")}>
            <FormField
              label={t("models.chatModel")}
              required
              hint={t("models.chatModelHint")}
            >
              <SelectFrame />
            </FormField>
            <FormField label={t("models.embeddingModel")}>
              {/* Same read-only box as the real tab */}
              <div className="rounded-small border-line bg-disabled flex h-12 items-center border px-4">
                <SkeletonBlock className="h-4 w-40" />
              </div>
            </FormField>
            <LockedNote tone="warning" icon={<Lock className="size-4" aria-hidden />}>
              {t("models.embeddingLocked")}
            </LockedNote>
          </FieldSection>

          <FieldSection title={t("behavior.title")}>
            <FormField
              label={t("behavior.systemInstructions")}
              hint={t("behavior.systemInstructionsHint")}
            >
              <InputFrame tall />
            </FormField>
            <FormField label={t("behavior.tonePreset")}>
              <SegmentedFrame
                options={TONE_PRESET_VALUES.map((value) =>
                  t(`options.tone.${value}`),
                )}
              />
            </FormField>
          </FieldSection>

          <FieldSection title={t("answer.title")}>
            <div className="flex flex-wrap gap-8">
              <FormField label={t("answer.answerLength")}>
                <SegmentedFrame
                  options={ANSWER_LENGTH_VALUES.map((value) =>
                    t(`options.answerLength.${value}`),
                  )}
                />
              </FormField>
              <FormField label={t("answer.formatting")}>
                <SegmentedFrame
                  options={ANSWER_FORMAT_VALUES.map((value) =>
                    t(`options.answerFormat.${value}`),
                  )}
                />
              </FormField>
            </div>
            <FormField
              label={t("answer.language")}
              hint={t("answer.languageHint")}
            >
              <SelectFrame />
            </FormField>

            {/* Same as StarterQuestionsField. How many questions there are
                comes from the data, so the rows and the add link are grey. */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-p4 text-ink font-bold">{t("starter.label")}</span>
                <p className="text-c1 text-ink-secondary">
                  {t("starter.hint", { max: STARTER_QUESTIONS_MAX })}
                </p>
              </div>
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-2">
                  <span className="text-ink-muted inline-flex size-6 shrink-0 items-center justify-center">
                    <GripVertical className="size-5" aria-hidden />
                  </span>
                  <div className="rounded-input border-line bg-card flex h-14 flex-1 items-center border px-4">
                    <SkeletonBlock className="h-4 w-1/2" />
                  </div>
                  <span className="rounded-small border-line bg-subtle text-ink inline-flex size-12 shrink-0 items-center justify-center border">
                    <X className="size-5" aria-hidden />
                  </span>
                </div>
              ))}
              <SkeletonBlock className="h-4 w-40" />
            </div>

            <FormField
              label={t("answer.sourceVisibility")}
              hint={t("answer.sourceVisibilityHint")}
            >
              <SegmentedFrame
                options={SOURCE_VISIBILITY_VALUES.map((value) =>
                  t(`options.sourceVisibility.${value}`),
                )}
              />
            </FormField>
          </FieldSection>

          {/* Same as AdvancedSettings, open as on the real tab */}
          <div className="rounded-card-sm border-line border">
            <div className="flex w-full items-center gap-4 px-6 py-5">
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-s1 text-ink block">{t("advanced.title")}</span>
                <span className="text-p3 text-ink-secondary block">
                  {t("advanced.hintEdit")}
                </span>
              </span>
              <ChevronDown className="text-ink-muted size-5 shrink-0 rotate-180" aria-hidden />
            </div>

            <div className="border-line flex flex-col gap-8 border-t px-6 py-6">
              <FieldSection title={t("advanced.generation")}>
                <div className="@2xl:grid-cols-2 grid gap-5">
                  <NumberFieldSkeleton name="temperature" />
                  <NumberFieldSkeleton name="maxResponseTokens" />
                </div>
              </FieldSection>

              <FieldSection title={t("advanced.retrieval")}>
                <div className="@2xl:grid-cols-2 grid gap-5">
                  <NumberFieldSkeleton name="topK" />
                  <FormField
                    label={t("advanced.searchMode")}
                    hint={t("advanced.searchModeHint")}
                  >
                    <SelectFrame />
                  </FormField>
                </div>
                <NumberFieldSkeleton name="maxContextTokens" />
              </FieldSection>

              <FieldSection title={t("advanced.chunking")}>
                <div className="@2xl:grid-cols-2 grid gap-5">
                  <NumberFieldSkeleton name="chunkSize" />
                  <NumberFieldSkeleton name="chunkOverlap" />
                </div>
                <LockedNote tone="warning" icon={<Lock className="size-4" aria-hidden />}>
                  {t("advanced.chunkingNote")}
                </LockedNote>
              </FieldSection>
            </div>
          </div>
        </div>

        {/* Same as the form footer before any change: both buttons disabled */}
        <footer className="border-line flex flex-wrap items-center gap-4 border-t pt-6">
          <p className="text-c1 text-ink-secondary flex-1">{t("form.allSaved")}</p>
          <Button
            type="button"
            variant="outline"
            disabled
            className="rounded-input border-line text-btn-md h-12 px-5"
          >
            {t("form.discard")}
          </Button>
          <Button
            type="button"
            disabled
            className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-6"
          >
            {tCommon("actions.saveChanges")}
          </Button>
        </footer>
      </div>

      <aside className="flex flex-col gap-6">
        {/* The name, status and note all come from the chatbot */}
        <section className="rounded-card-sm border-line bg-card border p-6">
          <h2 className="text-eyebrow text-ink-muted font-mono uppercase">
            {t("aside.title")}
          </h2>
          <SkeletonBlock className="mt-4 h-5 w-40" />
          <SkeletonBlock className="rounded-pill mt-4 h-7 w-20" />
          <div className="mt-4 flex flex-col gap-1.5">
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-3/5" />
          </div>
        </section>

        {/* Same as DangerZoneCard in this column; its text names the chatbot */}
        <section className="rounded-card-sm border-danger-text/20 bg-danger-tint border p-6">
          <h2 className="text-s1 text-danger-text">{t("aside.dangerZone")}</h2>
          <div className="mt-3 flex flex-col gap-2 py-1">
            <SkeletonBlock className="bg-card h-3.5 w-full" />
            <SkeletonBlock className="bg-card h-3.5 w-11/12" />
            <SkeletonBlock className="bg-card h-3.5 w-full" />
            <SkeletonBlock className="bg-card h-3.5 w-1/2" />
          </div>
          <div inert>
            <Button variant="destructive" className="rounded-pill mt-5 h-11 gap-2 px-5">
              <Trash2 aria-hidden className="size-4" />
              {t("aside.deleteChatbot")}
            </Button>
          </div>
        </section>
      </aside>
    </div>
  );
}
