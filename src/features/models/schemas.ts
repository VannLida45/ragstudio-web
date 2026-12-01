import { z } from "zod";
import {
  MODEL_ID_MAX,
  MODEL_NAME_MAX,
  MODEL_REASON_MAX,
  MODEL_TYPES,
  MODELS_COPY,
} from "@/constants/models";

/** "Add model" form. `takenNames` are the display names already in the list. */
export function addModelSchema(takenNames: string[]) {
  const used = new Set(takenNames.map((name) => name.trim().toLowerCase()));

  return z.object({
    name: z
      .string()
      .trim()
      .min(1, MODELS_COPY.nameRequired)
      .max(MODEL_NAME_MAX, `Max ${MODEL_NAME_MAX} characters`)
      .refine((name) => !used.has(name.toLowerCase()), MODELS_COPY.nameTaken),
    type: z.enum(MODEL_TYPES),
    modelId: z
      .string()
      .trim()
      .min(1, MODELS_COPY.modelIdRequired)
      .max(MODEL_ID_MAX, `Max ${MODEL_ID_MAX} characters`),
  });
}

export type AddModelValues = z.infer<ReturnType<typeof addModelSchema>>;

/** Reason box in the Enable, Disable and Remove pop-ups. */
export const modelReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, MODELS_COPY.reasonRequired)
    .max(MODEL_REASON_MAX, `Max ${MODEL_REASON_MAX} characters`),
});

export type ModelReasonValues = z.infer<typeof modelReasonSchema>;
