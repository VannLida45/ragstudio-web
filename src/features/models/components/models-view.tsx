"use client";

import { useState } from "react";
import {
  ChevronDown,
  Layers,
  ListFilter,
  MessageSquare,
  Plus,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  MODEL_ROLE_LABEL,
  MODEL_ROLE_LOCK,
  MODEL_STATUS_LABEL,
  MODEL_STATUS_TONE,
  MODEL_STATUSES,
  MODEL_TYPE_LABEL,
  MODEL_TYPES,
  MODELS_FILTER_ALL,
  MODEL_ERROR_COPY,
  MODELS_COPY,
  MODELS_PAGE_SIZE,
  NO_FALLBACK,
  type ModelRole,
  type ModelStatus,
  type ModelType,
} from "@/constants/models";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { buttonStyles } from "@/features/account/styles";
import {
  ModerationSelect,
  SelectDot,
} from "@/features/moderation/components/moderation-select";
import {
  addModelAction,
  removeFallbackAction,
  runModelAction,
  setDefaultModelAction,
  type ModelActionResult,
} from "@/actions/model.action";
import { cn } from "@/lib/utils";
import { formatCount, formatTokens, modelRole, modelSource } from "../format";
import type { AddModelValues } from "../schemas";
import type { AdminModel, PlatformDefaults } from "../types";
import { AddModelModal } from "./add-model-modal";
import { ChooseDefaultModal, type DefaultSlot } from "./choose-default-modal";
import { ModelActionModal, type ModelAction } from "./model-action-modal";

const filterIconClass = "size-4 shrink-0";

const typeIcon: Record<ModelType, React.ReactNode> = {
  CHAT: <MessageSquare className={filterIconClass} aria-hidden />,
  EMBEDDING: <Layers className={filterIconClass} aria-hidden />,
};

/** Dot colour for each status filter, in the same style as the Users page. */
const statusDot: Record<ModelStatus, string> = {
  ENABLED: "bg-success-text",
  DISABLED: "bg-danger-text",
};

const allOption = {
  value: MODELS_FILTER_ALL,
  label: "All",
  icon: <ListFilter className={filterIconClass} aria-hidden />,
};

const typeOptions = [
  allOption,
  ...MODEL_TYPES.map((t) => ({
    value: t,
    label: MODEL_TYPE_LABEL[t],
    icon: typeIcon[t],
  })),
];

const statusOptions = [
  allOption,
  ...MODEL_STATUSES.map((s) => ({
    value: s,
    label: MODEL_STATUS_LABEL[s],
    icon: <SelectDot className={statusDot[s]} />,
  })),
];

const roleClass: Record<ModelRole, string> = {
  DEFAULT_CHAT: "bg-accent-tint text-accent",
  DEFAULT_EMBEDDING: "bg-info-tint text-info-text",
  SYSTEM_FALLBACK: "bg-warning-tint text-warning-text",
};

const defaultFields: { slot: DefaultSlot; label: string }[] = [
  { slot: "chatModelId", label: "Default chat model" },
  { slot: "embeddingModelId", label: "Default embedding model" },
  { slot: "fallbackModelId", label: "System fallback model" },
];

const rowButton = "h-9 px-4";

/** Admin "Models": platform defaults on top, then the table of every model. */
export function ModelsView({
  models,
  defaults,
}: {
  models: AdminModel[];
  defaults: PlatformDefaults;
}) {
  const [type, setType] = useState(MODELS_FILTER_ALL);
  const [status, setStatus] = useState(MODELS_FILTER_ALL);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [slot, setSlot] = useState<DefaultSlot | null>(null);
  const [action, setAction] = useState<{
    type: ModelAction;
    model: AdminModel;
  } | null>(null);
  const toast = useAccountToast();

  const byId = (id: string) => models.find((model) => model.id === id);
  const fallback = byId(defaults.fallbackModelId);

  const rows = models.filter(
    (model) =>
      (type === MODELS_FILTER_ALL || model.type === type) &&
      (status === MODELS_FILTER_ALL || model.status === status),
  );
  // Removing the last row of the last page must not leave an empty page.
  const pageCount = Math.max(1, Math.ceil(rows.length / MODELS_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice(
    (currentPage - 1) * MODELS_PAGE_SIZE,
    currentPage * MODELS_PAGE_SIZE,
  );

  function filterChanged(set: (value: string) => void) {
    return (value: string) => {
      set(value);
      setPage(1);
    };
  }

  function errorText({ errorCode, status }: ModelActionResult) {
    return status === 401
      ? MODELS_COPY.signedOut
      : (MODEL_ERROR_COPY[errorCode ?? ""] ?? MODELS_COPY.saveFailed);
  }

  function showError(result: ModelActionResult) {
    toast.show({
      tone: "danger",
      title: MODELS_COPY.saveFailedTitle,
      description: errorText(result),
    });
  }

  /** The form shows the error itself, so it gets the result back. */
  async function addModel(values: AddModelValues) {
    const result = await addModelAction(values);
    if (result.errorCode) return result;
    setAdding(false);
    toast.show({
      tone: "success",
      title: "Model added",
      description: `${values.name} is enabled and ready to use.`,
    });
    return result;
  }

  async function chooseDefault(slot: DefaultSlot, modelId: string) {
    setSlot(null);
    // An empty id is "No fallback model": the current fallback stops being one.
    const result = modelId
      ? await setDefaultModelAction(slot, modelId)
      : await removeFallbackAction(defaults.fallbackModelId);
    if (result.errorCode) return showError(result);
    if (!modelId) {
      toast.show({
        tone: "success",
        title: "System fallback removed",
        description: "No model is the system fallback now.",
      });
      return;
    }
    const name = byId(modelId)?.name ?? "";
    toast.show({
      tone: "success",
      title:
        slot === "fallbackModelId"
          ? "System fallback switched"
          : "Default model updated",
      description:
        slot === "fallbackModelId"
          ? `${name} is now the system fallback.`
          : `${name} is now the default for new chatbots.`,
    });
  }

  /** Returns the error to show in the pop-up, which stays open with the reason. */
  async function runAction(reason: string): Promise<string | undefined> {
    if (!action) return;
    const { type: kind, model } = action;
    // Chatbots on a chat model that goes away move to the system fallback.
    // Null while the API does not send the count.
    const moved =
      kind !== "enable" && model.type === "CHAT" ? model.chatbotCount : 0;

    const result = await runModelAction(kind, model.id, reason);
    if (result.errorCode) return errorText(result);
    setAction(null);

    const done = { disable: "disabled", enable: "enabled", remove: "removed" }[kind];
    toast.show({
      tone: kind === "enable" ? "success" : "danger",
      title: `Model ${done}`,
      description:
        moved === null && fallback
          ? `${model.name} was ${done}. Its chatbots now use ${fallback.name}.`
          : moved && moved > 0 && fallback
            ? `${model.name} was ${done}. ${formatCount(moved)} chatbots now use ${fallback.name}.`
            : `${model.name} was ${done}.`,
    });
  }

  const columns: DataTableColumn<AdminModel>[] = [
    {
      key: "model",
      header: "Model",
      className: "w-1/4",
      cell: (row) => (
        <span className="flex flex-col">
          <span className="text-p4 text-ink font-bold">{row.name}</span>
          <span className="text-c1 text-ink-secondary">{modelSource(row)}</span>
        </span>
      ),
    },
    { key: "type", header: "Type", cell: (row) => MODEL_TYPE_LABEL[row.type] },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusPill
          tone={MODEL_STATUS_TONE[row.status]}
          className="text-c3 px-2.5 font-bold tracking-wider"
        >
          {MODEL_STATUS_LABEL[row.status]}
        </StatusPill>
      ),
    },
    {
      key: "context",
      header: "Context window",
      cell: (row) => formatTokens(row.contextTokens),
    },
    {
      key: "using",
      header: "Chatbots using",
      cell: (row) =>
        row.chatbotCount === null
          ? MODELS_COPY.countUnknown
          : formatCount(row.chatbotCount),
    },
    {
      key: "role",
      header: "Role",
      cell: (row) => {
        const role = modelRole(row, defaults);
        if (!role) return <span aria-label="No role">—</span>;
        return (
          <StatusPill
            tone="info"
            className={cn("text-c3 px-2.5 font-bold tracking-wider", roleClass[role])}
          >
            {MODEL_ROLE_LABEL[role]}
          </StatusPill>
        );
      },
    },
    {
      key: "action",
      header: "Action",
      className: "text-center",
      cell: (row) => {
        // Defaults and the fallback cannot be disabled or removed.
        const role = modelRole(row, defaults);
        if (role)
          return (
            <span className="text-c1 text-warning">{MODEL_ROLE_LOCK[role]}</span>
          );
        const enabled = row.status === "ENABLED";
        return (
          <span className="flex justify-center gap-2">
            <Button
              type="button"
              aria-label={`${enabled ? "Disable" : "Enable"} ${row.name}`}
              className={cn(
                enabled ? buttonStyles.outline : buttonStyles.primary,
                rowButton,
              )}
              onClick={() =>
                setAction({ type: enabled ? "disable" : "enable", model: row })
              }
            >
              {enabled ? "Disable" : "Enable"}
            </Button>
            <Button
              type="button"
              aria-label={`Remove ${row.name}`}
              className={cn(buttonStyles.dangerOutline, "border-line", rowButton)}
              onClick={() => setAction({ type: "remove", model: row })}
            >
              Remove
            </Button>
          </span>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Models"
        description="Enable models and choose the platform defaults. Models run locally on the platform server."
      />

      <div className="mt-8 flex flex-col gap-6">
        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <h2 className="text-h5 text-ink">Platform defaults</h2>
          <p className="text-p4 text-ink-secondary mt-1">
            Applied to new chatbots and used when a chatbot has no fallback
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {defaultFields.map((field) => {
              const id = `default-${field.slot}`;
              return (
                <div key={field.slot} className="flex flex-col gap-2">
                  <label htmlFor={id} className="text-p4 text-ink font-bold">
                    {field.label}
                  </label>
                  {/* Looks like a dropdown; opens the pop-up that explains the change. */}
                  <button
                    id={id}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setSlot(field.slot)}
                    className="rounded-input border-line bg-card text-p3 text-ink hover:border-line-strong flex h-12 items-center justify-between gap-2 border px-4 text-left transition-colors"
                  >
                    <span className="truncate">
                      {byId(defaults[field.slot])?.name ??
                        (field.slot === "fallbackModelId"
                          ? NO_FALLBACK.label
                          : "Choose a model")}
                    </span>
                    <ChevronDown className="text-ink-secondary size-4 shrink-0" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">Model list</h2>
              <p className="text-p4 text-ink-secondary mt-1">
                All chat and embedding models on the platform server
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ModerationSelect
                label="Type"
                valuePrefix="Type:"
                options={typeOptions}
                value={type}
                onChange={filterChanged(setType)}
                className="w-48 max-w-full"
              />
              <ModerationSelect
                label="Status"
                valuePrefix="Status:"
                options={statusOptions}
                value={status}
                onChange={filterChanged(setStatus)}
                className="w-48 max-w-full"
              />
              <Button
                type="button"
                className={cn(
                  buttonStyles.primary,
                  "text-btn-md rounded-input h-12 px-6",
                )}
                onClick={() => setAdding(true)}
              >
                <Plus className="size-4" aria-hidden />
                Add model
              </Button>
            </div>
          </div>

          <DataTable
            className="mt-6"
            caption="Model list"
            columns={columns}
            rows={pageRows}
            rowKey={(row) => row.id}
            emptyText="No models match these filters."
          />

          <TablePagination
            className="mt-6"
            page={currentPage}
            pageSize={MODELS_PAGE_SIZE}
            total={rows.length}
            itemLabel="models"
            onPageChange={setPage}
          />
        </section>
      </div>

      <AddModelModal
        open={adding}
        takenNames={models.map((model) => model.name)}
        onAdd={addModel}
        onClose={() => setAdding(false)}
      />
      <ChooseDefaultModal
        slot={slot}
        models={models}
        defaults={defaults}
        onConfirm={chooseDefault}
        onClose={() => setSlot(null)}
      />
      <ModelActionModal
        action={action}
        fallbackName={fallback?.name ?? ""}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      />
      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}
