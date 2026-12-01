import { z } from "zod";
import {
  ADVANCED_RANGES,
  BOT_DESCRIPTION_MAX,
  BOT_NAME_MAX,
  BOT_NAME_PATTERN,
  SYSTEM_INSTRUCTIONS_MAX,
  CUSTOM_TONE_MAX,
  STARTER_QUESTIONS_MAX,
  STARTER_QUESTION_TEXT_MAX,
} from "@/constants/chatbot";
import { createTranslator, type Translator } from "@/i18n/translator";
import type { Messages } from "@/messages";
import configurationEn from "@/messages/en/configuration.json";
import { contextNeeded, contextTooSmall } from "./context-fit";

/** `useTranslations("configuration.validation")`: the text of every error here. */
export type ValidationT = Translator<"configuration.validation">;

/**
 * English text, for callers that do not pass their own `t` yet.
 * A screen should pass `useTranslations("configuration.validation")`, so the
 * errors show in the user's language.
 */
const englishT: ValidationT = createTranslator("en", {
  configuration: configurationEn,
} as Messages)("configuration.validation");

/** Error for a number outside its ADVANCED_RANGES limits. */
export function outOfRangeMessage(
  key: keyof typeof ADVANCED_RANGES,
  t: ValidationT = englishT,
) {
  const { min, max } = ADVANCED_RANGES[key];
  return t("outOfRange", { min, max });
}

/** Error when the chunk overlap is not smaller than the chunk size. */
export function overlapTooBigMessage(t: ValidationT = englishT) {
  return t("overlapTooBig");
}

export { contextNeeded, contextTooSmall } from "./context-fit";

/** Error when Max context is smaller than Top K × Chunk size. */
export function contextTooSmallMessage(
  values: { topK: number; chunkSize: number },
  t: ValidationT = englishT,
) {
  return t("contextTooSmall", {
    topK: values.topK,
    chunkSize: values.chunkSize,
    needed: contextNeeded(values),
  });
}

function makeBaseBasicInfoSchema(t: ValidationT) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, t("nameRequired"))
      .max(BOT_NAME_MAX, t("maxCharacters", { max: BOT_NAME_MAX }))
      .regex(BOT_NAME_PATTERN, t("nameCharacters")),
    description: z
      .string()
      .trim()
      .max(
        BOT_DESCRIPTION_MAX,
        t("maxCharacters", { max: BOT_DESCRIPTION_MAX }),
      ),
  });
}

/**
 * Step 1 of the create wizard, and the name and description on Configuration.
 * English errors. Use `makeBasicInfoSchema(taken, t)` for translated ones.
 */
export const basicInfoSchema = makeBaseBasicInfoSchema(englishT);

export type BasicInfoValues = z.infer<typeof basicInfoSchema>;

/**
 * Same as `basicInfoSchema`, plus a check that the name is not already taken.
 * `taken` is the names the owner already uses. Matching ignores case and
 * surrounding spaces, so "customer support" also clashes with "Customer Support".
 * Pass `t` to get the errors in the user's language.
 *
 * The Gateway is the real authority here — it can still reject a name that was
 * created in another tab. This only catches it early.
 */
export function makeBasicInfoSchema(
  taken: string[],
  t: ValidationT = englishT,
) {
  const used = new Set(taken.map((name) => name.trim().toLowerCase()));

  return makeBaseBasicInfoSchema(t).superRefine((values, ctx) => {
    if (used.has(values.name.trim().toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: nameTakenMessage(values.name, t),
      });
    }
  });
}

export function nameTakenMessage(name: string, t: ValidationT = englishT) {
  return t("nameTaken", { name: name.trim() });
}

/**
 * Every setting on the Configuration tab and on step 2 of the wizard.
 * `t` gives the errors in the user's language.
 */
export function makeConfigSchema(t: ValidationT = englishT) {
  const range = (key: keyof typeof ADVANCED_RANGES) =>
    z
      .number()
      .min(ADVANCED_RANGES[key].min, outOfRangeMessage(key, t))
      .max(ADVANCED_RANGES[key].max, outOfRangeMessage(key, t));

  return (
    z
      .object({
        chatModelId: z.string().min(1, t("chatModelRequired")),
        embeddingModelId: z.string().min(1, t("embeddingModelRequired")),
        systemInstructions: z
          .string()
          .trim()
          .max(
            SYSTEM_INSTRUCTIONS_MAX,
            t("maxCharacters", { max: SYSTEM_INSTRUCTIONS_MAX }),
          ),
        tonePreset: z.enum([
          "PROFESSIONAL",
          "FRIENDLY",
          "CASUAL",
          "FORMAL",
          "CUSTOM",
        ]),
        customTone: z
          .string()
          .trim()
          .max(CUSTOM_TONE_MAX, t("maxCharacters", { max: CUSTOM_TONE_MAX })),
        answerLength: z.enum(["CONCISE", "DETAILED"]),
        answerFormat: z.enum(["PLAIN", "MARKDOWN"]),
        language: z.enum(["AUTO", "KM", "EN", "KO"]),
        sourceVisibility: z.enum(["FULL", "NAME_ONLY", "HIDDEN"]),
        starterQuestions: z
          .array(
            z
              .string()
              .trim()
              .min(1)
              .max(
                STARTER_QUESTION_TEXT_MAX,
                t("maxCharacters", { max: STARTER_QUESTION_TEXT_MAX }),
              ),
          )
          .max(
            STARTER_QUESTIONS_MAX,
            t("maxStarterQuestions", { max: STARTER_QUESTIONS_MAX }),
          ),
        temperature: range("temperature"),
        maxResponseTokens: range("maxResponseTokens"),
        topK: range("topK"),
        searchMode: z.enum(["HYBRID", "SEMANTIC", "KEYWORD"]),
        maxContextTokens: range("maxContextTokens"),
        chunkSize: range("chunkSize"),
        chunkOverlap: range("chunkOverlap"),
      })
      // The overlap has to stay inside one chunk or indexing cannot run.
      .refine((values) => values.chunkOverlap < values.chunkSize, {
        path: ["chunkOverlap"],
        message: overlapTooBigMessage(t),
      })
      // Otherwise the AI service silently uses fewer passages than Top K.
      .superRefine((values, ctx) => {
        if (contextTooSmall(values)) {
          ctx.addIssue({
            code: "custom",
            path: ["maxContextTokens"],
            message: contextTooSmallMessage(values, t),
          });
        }
      })
      // "Custom" tone is only meaningful with text.
      .refine(
        (values) =>
          values.tonePreset !== "CUSTOM" || values.customTone.length > 0,
        { path: ["customTone"], message: t("customToneRequired") },
      )
  );
}

/** English errors. Use `makeConfigSchema(t)` for translated ones. */
export const configSchema = makeConfigSchema();

export type ConfigValues = z.infer<typeof configSchema>;
