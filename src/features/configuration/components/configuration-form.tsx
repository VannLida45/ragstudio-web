"use client";

import { useMemo, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveChatbotConfig } from "@/actions/chatbot.action";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { CONFIG_ERROR_CODES } from "@/constants/configuration";
import { useTranslations } from "@/i18n/client";
import type { LlmModel } from "@/types/chatbot";
import type { ChatbotDetail } from "@/features/chatbots/types";
import { makeConfigSchema, type ConfigValues } from "../schemas";
import { AdvancedSettings } from "./advanced-settings";
import { DangerZoneCard } from "@/features/chatbots/components/danger-zone-card";
import { ReindexDialog } from "./reindex-dialog";
import {
  AnswerBehaviorSection,
  BehaviorSection,
  ModelsSection,
  type SectionProps,
} from "./settings-sections";
import { fieldErrors, reindexChanges } from "../validate";

type ConfigurationFormProps = {
  chatbot: ChatbotDetail;
  /** The settings as they are saved, from GET /api/chatbots/{id}. */
  saved: ConfigValues;
  chatModels: LlmModel[];
  embeddingModels: LlmModel[];
};

/** The Configuration tab: every saved setting, with a save bar at the bottom. */
export function ConfigurationForm({
  chatbot,
  saved,
  chatModels,
  embeddingModels,
}: ConfigurationFormProps) {
  const t = useTranslations("configuration");
  const tReindex = useTranslations("configuration.reindex");
  const tValidation = useTranslations("configuration.validation");
  const tCommon = useTranslations("common");
  const [committed, setCommitted] = useState<ConfigValues>(saved);
  const [values, setValues] = useState<ConfigValues>(saved);
  const [submitted, setSubmitted] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [reindexOpen, setReindexOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  // The schema holds the error text, so it is built with this language's text.
  const schema = useMemo(() => makeConfigSchema(tValidation), [tValidation]);
  const parsed = schema.safeParse(values);
  const errors = submitted ? fieldErrors(parsed) : {};

  const dirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(committed),
    [values, committed],
  );
  const changes = useMemo(
    () => reindexChanges(committed, values, tReindex),
    [committed, values, tReindex],
  );

  function set<K extends keyof ConfigValues>(key: K, value: ConfigValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
    setSaveError(null);
  }

  function save() {
    setSubmitted(true);
    if (!parsed.success) return;
    // Chunk changes re-index every document, so ask first.
    if (changes.length > 0) {
      setReindexOpen(true);
      return;
    }
    commit();
  }

  /**
   * Saves everything. `confirmReindex` is true only when the owner came
   * through the re-index dialog, which is the one that warns about it.
   */
  function commit(confirmReindex = false) {
    setSaveError(null);
    startSaving(async () => {
      const result = await saveChatbotConfig(chatbot.id, values, confirmReindex);
      if (result.errorCode) {
        // Never show the code itself: a code without its own text gets the
        // general message.
        const known = CONFIG_ERROR_CODES.find(
          (code) => code === result.errorCode,
        );
        setSaveError(t(`errors.${known ?? "fallback"}`));
        return;
      }
      setCommitted(values);
      setSubmitted(false);
      setJustSaved(true);
      setReindexOpen(false);
    });
  }

  const sectionProps: SectionProps = {
    values,
    set,
    errors,
    chatModels,
    embeddingModels,
    mode: "edit",
  };

  return (
    <div className="@5xl:grid-cols-3 grid gap-6">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        // Its own container, so the field grids inside measure this column.
        className="rounded-card border-line bg-card shadow-subtle @container @5xl:col-span-2 border p-7"
      >
        <header className="border-line border-b pb-6">
          <h2 className="text-h4 text-ink">{t("form.title")}</h2>
          <p className="text-p3 text-ink-secondary mt-1">
            {t("form.description")}
          </p>
        </header>

        <div className="flex flex-col gap-8 py-8">
          <ModelsSection {...sectionProps} />
          <BehaviorSection {...sectionProps} />
          <AnswerBehaviorSection {...sectionProps} />
          <AdvancedSettings {...sectionProps} />
        </div>

        <footer className="border-line flex flex-wrap items-center gap-4 border-t pt-6">
          <p className="text-c1 text-ink-secondary flex-1">
            {dirty
              ? t("form.unsaved")
              : justSaved
                ? null
                : t("form.allSaved")}
          </p>

          {justSaved && !dirty && (
            <p className="text-c1 text-success-text flex items-center gap-1.5">
              <Check className="size-4" aria-hidden />
              {t("form.justSaved")}
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            disabled={!dirty || saving}
            onClick={() => {
              setValues(committed);
              setSubmitted(false);
              setSaveError(null);
            }}
            className="rounded-input border-line text-btn-md h-12 px-5"
          >
            {t("form.discard")}
          </Button>
          <Button
            type="submit"
            disabled={!dirty || saving}
            className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-6 transition-opacity hover:opacity-90"
          >
            {saving ? tCommon("actions.saving") : tCommon("actions.saveChanges")}
          </Button>
        </footer>

        {saveError && (
          <p role="alert" className="text-p4 text-danger-text mt-4">
            {saveError}
          </p>
        )}
      </form>

      <aside className="flex flex-col gap-6">
        <section className="rounded-card-sm border-line bg-card border p-6">
          <h2 className="text-eyebrow text-ink-muted font-mono uppercase">
            {t("aside.title")}
          </h2>
          <p className="text-s1 text-ink mt-3">{chatbot.name}</p>
          <StatusPill
            tone={CHATBOT_STATUS_TONE[chatbot.status]}
            className="mt-3"
          >
            {tCommon(`chatbotStatus.${chatbot.status}`)}
          </StatusPill>
          <p className="text-c1 text-ink-secondary mt-4">
            {chatbot.status === "DISABLED"
              ? t("aside.disabledNote")
              : t("aside.note")}
          </p>
        </section>

        {/* Same card and dialog as the Overview, sized for this column. */}
        <DangerZoneCard chatbot={chatbot} className="rounded-card-sm p-6" />
      </aside>

      <ReindexDialog
        open={reindexOpen}
        onOpenChange={setReindexOpen}
        changes={changes}
        documentCount={chatbot.readyDocumentCount}
        onConfirm={() => commit(true)}
      />
    </div>
  );
}
