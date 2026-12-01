"use client";

import { Collapsible } from "radix-ui";
import { ChevronDown, Lock, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  FieldSection,
  FormField,
  LockedNote,
} from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SEARCH_MODE_VALUES } from "@/constants/configuration";
import { useTranslations } from "@/i18n/client";
import type { MessageKey } from "@/i18n/translator";
import { ADVANCED_RANGES, ADVANCED_WARNINGS } from "@/constants/chatbot";
import {
  contextTooSmall,
  contextTooSmallMessage,
  outOfRangeMessage,
  overlapTooBigMessage,
  type ConfigValues,
} from "../schemas";
import type { SectionProps } from "./settings-sections";

type NumberKey =
  | "temperature"
  | "maxResponseTokens"
  | "topK"
  | "maxContextTokens"
  | "chunkSize"
  | "chunkOverlap";

export function AdvancedSettings({ values, set, errors, mode }: SectionProps) {
  const t = useTranslations("configuration.advanced");
  const tOptions = useTranslations("configuration.options");

  return (
    <Collapsible.Root
      defaultOpen={mode === "edit"}
      className="rounded-card-sm border-line border"
    >
      <Collapsible.Trigger className="group flex w-full items-center gap-4 px-6 py-5 text-left">
        <span className="flex flex-1 flex-col gap-1">
          <span className="text-s1 text-ink block">{t("title")}</span>
          <span className="text-p3 text-ink-secondary block">
            {mode === "create" ? t("hintCreate") : t("hintEdit")}
          </span>
        </span>
        <ChevronDown
          className="text-ink-muted size-5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </Collapsible.Trigger>

      <Collapsible.Content className="border-line flex flex-col gap-8 border-t px-6 py-6">
        <FieldSection title={t("generation")}>
          <div className="@2xl:grid-cols-2 grid gap-5">
            <NumberField
              name="temperature"
              label={t("temperature")}
              hint={t("temperatureHint")}
              values={values}
              set={set}
              errors={errors}
            />
            <NumberField
              name="maxResponseTokens"
              label={t("maxResponseTokens")}
              hint={t("maxResponseTokensHint")}
              values={values}
              set={set}
              errors={errors}
            />
          </div>
        </FieldSection>

        <FieldSection title={t("retrieval")}>
          <div className="@2xl:grid-cols-2 grid gap-5">
            <NumberField
              name="topK"
              label={t("topK")}
              hint={t("topKHint")}
              values={values}
              set={set}
              errors={errors}
            />
            <FormField
              label={t("searchMode")}
              hint={t("searchModeHint")}
              error={errors.searchMode}
            >
              <Select
                label={t("searchMode")}
                options={SEARCH_MODE_VALUES.map((value) => ({
                  value,
                  label: tOptions(`searchMode.${value}`),
                }))}
                value={values.searchMode}
                onChange={(value) =>
                  set("searchMode", value as ConfigValues["searchMode"])
                }
              />
            </FormField>
          </div>
          <NumberField
            name="maxContextTokens"
            label={t("maxContextTokens")}
            hint={t("maxContextTokensHint")}
            values={values}
            set={set}
            errors={errors}
          />
        </FieldSection>

        <FieldSection title={t("chunking")}>
          <div className="@2xl:grid-cols-2 grid gap-5">
            <NumberField
              name="chunkSize"
              label={t("chunkSize")}
              hint={t("chunkSizeHint")}
              values={values}
              set={set}
              errors={errors}
            />
            <NumberField
              name="chunkOverlap"
              label={t("chunkOverlap")}
              hint={t("chunkOverlapHint")}
              values={values}
              set={set}
              errors={errors}
            />
          </div>
          <LockedNote
            tone="warning"
            icon={<Lock className="size-4" aria-hidden />}
          >
            {t("chunkingNote")}
          </LockedNote>
        </FieldSection>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

function NumberField({
  name,
  label,
  hint,
  values,
  set,
  errors,
}: {
  name: NumberKey;
  label: string;
  hint: string;
} & Pick<SectionProps, "values" | "set" | "errors">) {
  const t = useTranslations("configuration.validation");
  const { min, max, step } = ADVANCED_RANGES[name];
  // Shown while typing, not only after Save: in the wizard, Continue is
  // disabled while a number is out of range and would never say why.
  // An empty box is stored as NaN, so it counts as invalid too.
  const value = values[name];
  const outOfRange = Number.isNaN(value) || value < min || value > max;
  // Also shown while typing: the overlap has to be smaller than the chunk
  // size. It is checked again when either of the two boxes changes.
  const overlapTooBig =
    name === "chunkOverlap" && values.chunkOverlap >= values.chunkSize;
  // Also live: Max context must hold Top K passages of Chunk size, so it is
  // checked again when any of the three boxes changes.
  const contextSmall = name === "maxContextTokens" && contextTooSmall(values);
  const error = outOfRange
    ? outOfRangeMessage(name, t)
    : overlapTooBig
      ? overlapTooBigMessage(t)
      : contextSmall
        ? contextTooSmallMessage(values, t)
        : errors[name];

  return (
    <FormField
      htmlFor={name}
      label={label}
      hint={`${hint} ${min}–${max}.`}
      error={error}
    >
      <Input
        id={name}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        aria-invalid={Boolean(error)}
        value={Number.isNaN(value) ? "" : value}
        onChange={(event) => {
          // An empty box gives NaN. It is kept, so the owner can clear the
          // box and type a new number; the form stays invalid until then.
          const next = event.target.valueAsNumber;
          // A number over the max is not accepted, so the key press does
          // nothing. Below the min is allowed while typing ("1" on the way
          // to "128"), and the field shows an error until it is fixed.
          if (next > max) return;
          set(name, next);
        }}
        className="rounded-input border-line bg-card text-p3 text-ink tabular aria-invalid:border-danger-text h-12"
      />
      {!error && <RangeWarning name={name} value={value} />}
    </FormField>
  );
}

/** Badge for an allowed but very small or very large value (ADVANCED_WARNINGS). */
function RangeWarning({ name, value }: { name: NumberKey; value: number }) {
  const t = useTranslations("configuration.warnings");
  const side = rangeWarning(name, value);
  if (!side) return null;
  return (
    <Badge variant="warning" className="mt-2 whitespace-normal" role="status">
      <TriangleAlert aria-hidden />
      {t(WARNING_KEY[name][side]!)}
    </Badge>
  );
}

type WarningKey = MessageKey<"configuration.warnings">;

/** Message key of each warning, in "configuration.warnings". */
const WARNING_KEY: Record<NumberKey, { low?: WarningKey; high?: WarningKey }> =
  {
    temperature: { high: "temperatureHigh" },
    maxResponseTokens: {
      low: "maxResponseTokensLow",
      high: "maxResponseTokensHigh",
    },
    topK: { low: "topKLow", high: "topKHigh" },
    maxContextTokens: {
      low: "maxContextTokensLow",
      high: "maxContextTokensHigh",
    },
    chunkSize: { low: "chunkSizeLow", high: "chunkSizeHigh" },
    chunkOverlap: { low: "chunkOverlapLow", high: "chunkOverlapHigh" },
  };

/** Which end a value is near ("low" or "high"), or null when it is near neither. */
export function rangeWarning(
  name: NumberKey,
  value: number,
): "low" | "high" | null {
  const { low, high } = ADVANCED_WARNINGS[name];
  if (low !== undefined && WARNING_KEY[name].low && value <= low) return "low";
  if (high !== undefined && WARNING_KEY[name].high && value >= high)
    return "high";
  return null;
}
