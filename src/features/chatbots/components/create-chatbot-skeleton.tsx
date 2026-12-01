"use client";

import { Info } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FormField, LockedNote } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BOT_DESCRIPTION_MAX, BOT_NAME_MAX } from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import { WizardAside } from "./wizard-aside";
import { WizardStepper, type WizardStep } from "./wizard-stepper";

// Loading screen for "Create chatbot", shown while the models and the
// owner's chatbot names load. It is step 1 of CreateChatbotWizard as it
// first opens, with nothing loaded into it: empty boxes and real buttons.
// The form is `inert`, so nothing can be typed or clicked until it is ready.
// A client file only to read the texts in the user's language.

export function CreateChatbotSkeleton() {
  const t = useTranslations("chatbots");
  const tActions = useTranslations("common.actions");

  /** Same steps as CreateChatbotWizard. */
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

  return (
    <div
      role="status"
      aria-label={t("loading.create")}
      aria-busy="true"
      className="flex w-full flex-col gap-8"
    >
      <PageHeader
        title={t("actions.create")}
        description={t("wizard.description")}
      />

      <div className="rounded-card border-line bg-card shadow-subtle border p-7">
        <WizardStepper steps={STEPS} current={0} />
      </div>

      <div className="@5xl:grid-cols-3 grid gap-6">
        <div className="rounded-card border-line bg-card shadow-subtle @container @5xl:col-span-2 border p-7">
          {/* Same as StepBasicInfo with empty boxes */}
          <div inert className="flex flex-col gap-6">
            <header>
              <h2 className="text-h4 text-ink">
                {t("wizard.steps.basicTitle")}
              </h2>
              <p className="text-p3 text-ink-secondary mt-1">
                {t("wizard.basic.intro")}
              </p>
            </header>

            <FormField
              htmlFor="bot-name-loading"
              label={t("wizard.basic.nameLabel")}
              hint={t("wizard.basic.nameHint", { max: BOT_NAME_MAX })}
              counter={`0/${BOT_NAME_MAX}`}
            >
              <Input
                id="bot-name-loading"
                placeholder={t("wizard.basic.namePlaceholder")}
                autoComplete="off"
                className="rounded-input border-line bg-card text-p3 text-ink h-12"
              />
            </FormField>

            <FormField
              htmlFor="bot-description-loading"
              label={t("wizard.basic.descriptionLabel")}
              hint={t("wizard.basic.descriptionHint", {
                max: BOT_DESCRIPTION_MAX,
              })}
              counter={`0/${BOT_DESCRIPTION_MAX}`}
            >
              <Textarea
                id="bot-description-loading"
                rows={3}
                placeholder={t("wizard.basic.descriptionPlaceholder")}
              />
            </FormField>

            <LockedNote icon={<Info className="size-4" aria-hidden />}>
              {t("wizard.basic.draftNote")}
            </LockedNote>
          </div>

          {/* Cancel, step count, Continue */}
          <footer inert className="border-line mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
            <Button
              variant="outline"
              className="rounded-input border-line text-btn-md h-12 px-5"
            >
              {tActions("cancel")}
            </Button>
            <span className="text-c1 text-ink-muted flex-1 text-center">
              {t("wizard.stepOf", { step: 1, total: STEPS.length })}
            </span>
            {/* Disabled like the real one: the step is still empty */}
            <Button
              disabled
              className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-6"
            >
              {tActions("continue")}
            </Button>
          </footer>
        </div>

        {/* The preview and checklist as they start: nothing typed or done yet */}
        <WizardAside
          name=""
          description=""
          status="DRAFT"
          checklist={[
            {
              label: t("wizard.aside.document"),
              hint: t("wizard.aside.documentHint"),
              done: false,
            },
            {
              label: t("wizard.aside.model"),
              hint: t("wizard.aside.modelHint"),
              done: false,
            },
            {
              label: t("wizard.aside.channel"),
              hint: t("wizard.aside.channelHint"),
              done: false,
            },
          ]}
        />
      </div>
    </div>
  );
}
