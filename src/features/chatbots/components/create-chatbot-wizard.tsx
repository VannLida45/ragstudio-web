"use client";

import { BOT_NAME_PATTERN } from "@/constants/chatbot";
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CircleArrowLeft } from "lucide-react";
import {
  createChatbot,
  renameChatbot,
  saveChatbotConfig,
} from "@/actions/chatbot.action";
import { deleteDocument } from "@/actions/document.action";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AdvancedSettings } from "@/features/configuration/components/advanced-settings";
import {
  AnswerBehaviorSection,
  BehaviorSection,
  ModelsSection,
  type SectionProps,
} from "@/features/configuration/components/settings-sections";
import {
  makeBasicInfoSchema,
  makeConfigSchema,
  nameTakenMessage,
  type BasicInfoValues,
  type ConfigValues,
} from "@/features/configuration/schemas";
import { fieldErrors } from "@/features/configuration/validate";
import { MAX_IMPORT_URLS } from "@/constants/knowledge-base";
import { importLinks } from "@/features/knowledge-base/import";
import { toKnowledgeSource } from "@/features/knowledge-base/types";
import { UploadError } from "@/features/knowledge-base/upload";
import { useTranslations } from "@/i18n/client";
import type { LlmModel } from "@/types/chatbot";
import type { KnowledgeSource } from "@/types/knowledge-base";
import { chatbotErrorText } from "../error-text";
import type { ChatbotDetail } from "../types";
import { CreatedSummary } from "./created-summary";
import { StepBasicInfo } from "./step-basic-info";
import { StepKnowledgeBase, type UploadingFile } from "./step-knowledge-base";
import { uploadWithProgress } from "../upload-progress";
import { WizardAside } from "./wizard-aside";
import { WizardStepper, type WizardStep } from "./wizard-stepper";

type CreateChatbotWizardProps = {
  chatModels: LlmModel[];
  embeddingModels: LlmModel[];
  /** Settings a new chatbot starts with. */
  defaults: ConfigValues;
  /** Names the owner already uses, so step 1 can reject a duplicate. */
  existingNames: string[];
};

/** Three steps, then a summary screen. The chatbot is created as a DRAFT. */
export function CreateChatbotWizard({
  chatModels,
  embeddingModels,
  defaults,
  existingNames,
}: CreateChatbotWizardProps) {
  const t = useTranslations("chatbots");
  const tError = useTranslations("chatbots.errors");
  const tActions = useTranslations("common.actions");
  // The validation messages belong to the Configuration texts.
  const tValidation = useTranslations("configuration.validation");
  const STEPS: WizardStep[] = [
    {
      title: t("wizard.steps.basicTitle"),
      hint: t("wizard.steps.basicHint"),
    },
    {
      title: t("wizard.steps.modelTitle"),
      hint: t("wizard.steps.modelHint"),
    },
    {
      title: t("wizard.steps.knowledgeTitle"),
      hint: t("wizard.steps.knowledgeHint"),
    },
  ];
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  // True once the owner has left the name box, so an empty name can complain
  // even though Continue is disabled and cannot be pressed.
  const [nameTouched, setNameTouched] = useState(false);
  // The chatbot as the API created it. Its status comes from the response,
  // because only the backend decides what a new chatbot starts as.
  const [created, setCreated] = useState<ChatbotDetail | null>(null);
  // Set when the chatbot was made but its step 2 settings were not saved.
  const [settingsWarning, setSettingsWarning] = useState(false);
  // True while the chatbot is being stored, so Create cannot run twice.
  const [saving, startSaving] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);

  const [basic, setBasic] = useState<BasicInfoValues>({
    name: "",
    description: "",
  });
  const [config, setConfig] = useState<ConfigValues>(defaults);
  // The rows of step 3 the API does not list: files and links still waiting
  // their turn, the one on its way, and the ones that failed. A file that
  // arrived stays here under its document id until the list has it.
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  // The picked files themselves, by source id. A source only holds the name
  // and the size. Removing a waiting row deletes its file, which skips it.
  const files = useRef(new Map<string, File>());
  // Link rows the owner removed before their turn came.
  const removedLinks = useRef(new Set<string>());
  // Ids of rows that are documents now, so removing one deletes the document.
  const documentIds = useRef(new Set<string>());
  // Sources are sent one after the other, in the order they were added.
  const queue = useRef<Promise<void>>(Promise.resolve());
  // The chatbot being made, so two files added together make only one.
  const creating = useRef<Promise<ChatbotDetail | null> | null>(null);
  // Steps 1 and 2 as they were saved, to tell what the owner changed after
  // going back from step 3.
  const saved = useRef<{ basic: BasicInfoValues; config: ConfigValues } | null>(
    null,
  );
  // Ids of the rows being uploaded or scraped right now.
  const [active, setActive] = useState<Set<string>>(new Set());
  // The file going up, for the progress bar.
  const [uploading, setUploading] = useState<UploadingFile | null>(null);
  // How many sources are still waiting or on their way.
  const [inFlight, setInFlight] = useState(0);
  // Goes up after every upload, import and delete: the list reads again.
  const [version, setVersion] = useState(0);
  // The chatbot's documents as the API lists them, reported by step 3.
  const [documents, setDocuments] = useState<KnowledgeSource[]>([]);
  // True once the owner is done with the steps: the summary shows.
  const [finished, setFinished] = useState(false);

  const basicSchema = useMemo(
    () => makeBasicInfoSchema(existingNames, tValidation),
    [existingNames, tValidation],
  );

  const basicParsed = basicSchema.safeParse(basic);
  const configSchema = useMemo(
    () => makeConfigSchema(tValidation),
    [tValidation],
  );
  const configParsed = configSchema.safeParse(config);

  const stepValid =
    step === 0 ? basicParsed.success : step === 1 ? configParsed.success : true;

  const allBasicErrors = fieldErrors(basicParsed);

  // A taken name shows straight away: typing more of the same name cannot fix
  // it, so hiding the reason until Continue would only confuse.
  const nameTaken = allBasicErrors.name === nameTakenMessage(basic.name, tValidation);

  // A symbol in the name shows its error straight away too, so the owner
  // sees why Continue is disabled as soon as they type it.
  const nameHasSymbol = !BOT_NAME_PATTERN.test(basic.name);

  const basicErrors = {
    // The name complains on blur too, because Continue is disabled while the
    // step is invalid and would otherwise never report why.
    name:
      submitted || nameTouched || nameTaken || nameHasSymbol
        ? allBasicErrors.name
        : undefined,
    description: submitted ? allBasicErrors.description : undefined,
  };
  const configErrors = submitted ? fieldErrors(configParsed) : {};

  // Before the chatbot exists there is no status yet, so the preview shows a
  // draft. Afterwards it shows what the API answered and nothing else: a
  // status worked out here would disagree with every other screen, and with
  // what Publish is allowed to do. The API moves a chatbot to PENDING itself
  // once a document is READY.
  const status = created ? created.status : "DRAFT";

  const aside = (
    <WizardAside
      name={basic.name}
      description={basic.description}
      status={status}
      checklist={[
        {
          label: t("wizard.aside.document"),
          hint: t("wizard.aside.documentHint"),
          // Ticks as soon as a file or link is added. Publishing still
          // needs it to be READY, which is checked on the chatbot page.
          done: sources.length > 0 || documents.length > 0,
        },
        {
          label: t("wizard.aside.model"),
          hint: t("wizard.aside.modelHint"),
          // The model is picked on step 2, so it only ticks from there,
          // even though a default model is filled in from the start.
          done: step >= 1 && Boolean(config.chatModelId),
        },
        {
          label: t("wizard.aside.channel"),
          hint: t("wizard.aside.channelHint"),
          done: false,
        },
      ]}
      details={
        created
          ? [
              {
                label: t("wizard.aside.chatModel"),
                value:
                  chatModels.find((model) => model.id === config.chatModelId)
                    ?.label ?? config.chatModelId,
              },
              {
                label: t("wizard.aside.tone"),
                value: t(`tone.${config.tonePreset}`),
              },
              {
                label: t("wizard.aside.documents"),
                value: t("wizard.aside.documentsAdded", {
                  count: documents.length,
                }),
              },
              {
                label: t("wizard.aside.status"),
                value: t(`statusLabel.${status}`),
              },
            ]
          : undefined
      }
    />
  );

  if (created && finished) {
    return (
      <div className="@5xl:grid-cols-3 grid w-full gap-6">
        <div className="@5xl:col-span-2">
          <CreatedSummary
            chatbotId={created.id}
            name={created.name}
            status={status}
            documentCount={documents.length}
            initialDocuments={documents}
            warnings={settingsWarning ? [t("wizard.settingsNotSaved")] : []}
          />
        </div>
        {aside}
      </div>
    );
  }

  /** Why a call failed, in words. Never the code itself. */
  function reason(errorCode: string | undefined) {
    return chatbotErrorText(tError, errorCode);
  }

  /**
   * The chatbot, made on the first call. A document has to belong to a
   * chatbot, so the first file or link added in step 3 saves it as a draft
   * and indexing can start at once. Answers null when it could not be made.
   */
  function ensureChatbot(): Promise<ChatbotDetail | null> {
    if (!creating.current) {
      setSaveError(null);
      saved.current = { basic, config };
      creating.current = createChatbot({
        name: basic.name,
        description: basic.description,
        config,
      })
        .then((result) => {
          if (!result.chatbot) {
            setSaveError(reason(result.errorCode));
            // Forget the try, so the next file or Create tries again.
            creating.current = null;
            return null;
          }
          // The chatbot exists even when its settings did not save, so the
          // summary says what is left to do.
          setSettingsWarning(Boolean(result.settingsErrorCode));
          setCreated(result.chatbot);
          return result.chatbot;
        })
        .catch(() => {
          setSaveError(tError("fallback"));
          creating.current = null;
          return null;
        });
    }
    return creating.current;
  }

  /**
   * Saves what the owner changed in steps 1 and 2 after the chatbot was made
   * (it is made when the first source is added). True when nothing is left to
   * save.
   */
  async function saveChanges(chatbot: ChatbotDetail) {
    const before = saved.current;
    if (!before) return true;

    if (
      basic.name !== before.basic.name ||
      basic.description !== before.basic.description
    ) {
      const result = await renameChatbot(chatbot.id, basic);
      if (result.errorCode) {
        setSaveError(reason(result.errorCode));
        return false;
      }
      if (result.data) setCreated(result.data);
    }

    if (JSON.stringify(config) !== JSON.stringify(before.config)) {
      // The owner is still creating the chatbot, so a new chunk size is the
      // first real choice and not a later change: no confirm dialog here.
      const result = await saveChatbotConfig(chatbot.id, config, true);
      if (result.errorCode) {
        setSaveError(reason(result.errorCode));
        return false;
      }
    }

    saved.current = { basic, config };
    return true;
  }

  function next() {
    setSubmitted(true);
    if (!stepValid) return;
    setSubmitted(false);

    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }

    // Last step: make the chatbot if no source has made it yet, save what
    // changed since, then show the summary.
    setSaveError(null);
    startSaving(async () => {
      const chatbot = await ensureChatbot();
      if (chatbot && (await saveChanges(chatbot))) setFinished(true);
    });
  }

  /** Changes the rows with these ids. */
  function patch(ids: string[], change: Partial<KnowledgeSource>) {
    setSources((current) =>
      current.map((source) =>
        ids.includes(source.id) ? { ...source, ...change } : source,
      ),
    );
  }

  /** Puts one job at the end of the line. A failed job never stops the next. */
  function enqueue(ids: string[], job: (chatbot: ChatbotDetail) => Promise<void>) {
    setInFlight((count) => count + 1);
    queue.current = queue.current.then(async () => {
      try {
        const chatbot = await ensureChatbot();
        if (!chatbot) {
          patch(ids, { status: "FAILED" });
          return;
        }
        setActive(new Set(ids));
        await job(chatbot);
      } catch {
        patch(ids, { status: "FAILED" });
      } finally {
        setActive(new Set());
        setInFlight((count) => count - 1);
      }
    });
  }

  /** Uploads one file (POST …/documents). Its row follows what happens. */
  function sendFile(source: KnowledgeSource) {
    enqueue([source.id], async (chatbot) => {
      const file = files.current.get(source.id);
      // The owner removed the row while it was waiting.
      if (!file) return;

      setUploading({
        name: source.name,
        typeLabel: source.typeLabel,
        sizeBytes: file.size,
        percent: 0,
      });
      try {
        const document = toKnowledgeSource(
          await uploadWithProgress(chatbot.id, file, (percent) =>
            setUploading((current) => current && { ...current, percent }),
          ),
        );
        // The row becomes the document, so it never blinks away while the
        // list is being read again.
        files.current.delete(source.id);
        documentIds.current.add(document.id);
        setSources((current) =>
          current.map((row) => (row.id === source.id ? document : row)),
        );
        setVersion((count) => count + 1);
      } catch (error) {
        patch([source.id], {
          status: "FAILED",
          failureReason: reason(
            error instanceof UploadError ? error.errorCode : undefined,
          ),
        });
      } finally {
        setUploading(null);
      }
    });
  }

  /** Imports up to MAX_IMPORT_URLS links in one job (POST …/crawl-jobs). */
  function sendLinks(batch: KnowledgeSource[]) {
    const ids = batch.map((source) => source.id);
    enqueue(ids, async (chatbot) => {
      const left = batch.filter(
        (source) => !removedLinks.current.has(source.id) && source.sourceUrl,
      );
      if (left.length === 0) return;

      const leftIds = left.map((source) => source.id);
      setActive(new Set(leftIds));
      const job = await importLinks(
        chatbot.id,
        left.map((source) => source.sourceUrl as string),
      );

      if (job.imported === 0) {
        patch(leftIds, {
          status: "FAILED",
          failureReason: reason(job.errorCode),
        });
        return;
      }

      // The pages are documents now, so the list shows them. A job answers
      // with counts, not with one result per link, so the links that failed
      // can only be counted.
      setSources((current) =>
        current.filter((source) => !leftIds.includes(source.id)),
      );
      if (job.failed > 0) {
        setSaveError(
          t("wizard.linksFailed", { failed: job.failed, total: left.length }),
        );
      }
      setVersion((count) => count + 1);
    });
  }

  function addFiles(picked: File[]) {
    const known = new Set(sources.map((source) => source.id));
    const added = picked
      .map((file) => ({ file, source: fileToSource(file) }))
      .filter(({ source }) => !known.has(source.id));

    for (const { file, source } of added) files.current.set(source.id, file);
    setSources((current) =>
      addNew(
        current,
        added.map(({ source }) => source),
      ),
    );
    for (const { source } of added) sendFile(source);
  }

  function addUrls(urls: string[]) {
    const known = new Set(sources.map((source) => source.id));
    const added = urls
      .map((url) => urlToSource(url, t("wizard.knowledge.webPage")))
      .filter((source) => !known.has(source.id));

    for (const source of added) removedLinks.current.delete(source.id);
    setSources((current) => addNew(current, added));
    for (let i = 0; i < added.length; i += MAX_IMPORT_URLS) {
      sendLinks(added.slice(i, i + MAX_IMPORT_URLS));
    }
  }

  /** A waiting or failed row just goes. A document is deleted from the API. */
  function removeSource(id: string) {
    const local = sources.some((source) => source.id === id);
    files.current.delete(id);
    removedLinks.current.add(id);
    setSources((current) => current.filter((source) => source.id !== id));

    if (!created || (local && !documentIds.current.has(id))) return;
    deleteDocument(created.id, id)
      .then((result) => {
        if (result.errorCode) setSaveError(reason(result.errorCode));
      })
      .catch(() => setSaveError(tError("fallback")))
      .finally(() => setVersion((count) => count + 1));
  }

  const busy = saving || inFlight > 0;

  const sectionProps: SectionProps = {
    values: config,
    set: (key, value) => setConfig((current) => ({ ...current, [key]: value })),
    errors: configErrors,
    chatModels,
    embeddingModels,
    // The embedding model can never change once the chatbot exists.
    mode: created ? "edit" : "create",
  };

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader
        title={t("actions.create")}
        description={t("wizard.description")}
      />

      <div className="rounded-card border-line bg-card shadow-subtle border p-7">
        <WizardStepper steps={STEPS} current={step} />
      </div>

      <div className="@5xl:grid-cols-3 grid gap-6">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            next();
          }}
          className="rounded-card border-line bg-card shadow-subtle @container @5xl:col-span-2 border p-7"
        >
          {step === 0 && (
            <StepBasicInfo
              values={basic}
              set={(key, value) =>
                setBasic((current) => ({ ...current, [key]: value }))
              }
              errors={basicErrors}
              onNameBlur={() => setNameTouched(true)}
            />
          )}

          {step === 1 && (
            <div className="flex flex-col gap-8">
              <header>
                <h2 className="text-h4 text-ink">
                  {t("wizard.steps.modelTitle")}
                </h2>
                <p className="text-p3 text-ink-secondary mt-1">
                  {t("wizard.model.intro")}
                </p>
              </header>

              <ModelsSection {...sectionProps} />
              <BehaviorSection {...sectionProps} />
              <AnswerBehaviorSection {...sectionProps} />
              <AdvancedSettings {...sectionProps} />
            </div>
          )}

          {step === 2 && (
            <StepKnowledgeBase
              sources={sources}
              chatbotId={created?.id}
              version={version}
              uploading={uploading}
              stageOf={(source) =>
                !active.has(source.id)
                  ? undefined
                  : source.kind === "URL"
                    ? "SCRAPING"
                    : "UPLOADING"
              }
              onAddFiles={addFiles}
              onAddUrls={addUrls}
              onRemove={removeSource}
              onDocuments={setDocuments}
            />
          )}

          <footer className="border-line mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
            {step === 0 ? (
              <Button
                asChild
                variant="outline"
                className="rounded-input border-line text-btn-md h-12 px-5"
              >
                <Link href="/chatbots">{tActions("cancel")}</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSubmitted(false);
                  setStep(step - 1);
                }}
                className="rounded-input border-line text-btn-md h-12 px-5"
              >
                <CircleArrowLeft className="size-4" aria-hidden />
                {tActions("back")}
              </Button>
            )}

            {/* The design has no step count on the last step. */}
            <span className="text-c1 text-ink-muted flex-1 text-center">
              {step < STEPS.length - 1 &&
                t("wizard.stepOf", { step: step + 1, total: STEPS.length })}
            </span>

            {step === STEPS.length - 1 && (
              <Button
                type="button"
                variant="ghost"
                onClick={next}
                disabled={busy}
                className="rounded-input text-btn-md text-ink h-12 px-5"
              >
                {t("wizard.skip")}
              </Button>
            )}

            <Button
              type="submit"
              // The design shows Continue greyed out while the step is empty.
              disabled={!stepValid || busy}
              className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-6 transition-opacity hover:opacity-90 disabled:cursor-not-allowed"
            >
              {step < STEPS.length - 1
                ? tActions("continue")
                : saving
                  ? t("wizard.creating")
                  : t("actions.create")}
            </Button>
          </footer>

          {saveError && (
            <p role="alert" className="text-p4 text-danger-text mt-4">
              {saveError}
            </p>
          )}
        </form>

        {aside}
      </div>
    </div>
  );
}

/** Adds sources, skipping any already in the list (same file or link twice). */
function addNew(current: KnowledgeSource[], added: KnowledgeSource[]) {
  const ids = new Set(current.map((source) => source.id));
  return [...current, ...added.filter((source) => !ids.has(source.id))];
}

/** A picked file becomes a QUEUED source. The engine moves it on from there. */
function fileToSource(file: File): KnowledgeSource {
  const extension = file.name.split(".").pop()?.toUpperCase() ?? "FILE";
  return {
    id: `src_${file.name}_${file.size}`,
    kind: "FILE",
    name: file.name,
    typeLabel: extension,
    sourceUrl: null,
    sizeBytes: file.size,
    status: "QUEUED",
    failureReason: null,
    chunks: 0,
    uploadedAt: new Date().toISOString(),
    lastIndexedAt: null,
  };
}

/** `typeLabel` is "Web page" in the user's language. */
function urlToSource(url: string, typeLabel: string): KnowledgeSource {
  return {
    id: `src_${url}`,
    kind: "URL",
    name: url.replace(/^https?:\/\//, ""),
    typeLabel,
    sourceUrl: url,
    sizeBytes: null,
    status: "QUEUED",
    failureReason: null,
    chunks: 0,
    uploadedAt: new Date().toISOString(),
    lastIndexedAt: null,
  };
}
