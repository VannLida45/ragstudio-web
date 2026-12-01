"use client";

import { Modal } from "@heroui/react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MODEL_STATUS_LABEL, MODEL_STATUS_TONE, MODEL_TYPE_LABEL } from "@/constants/models";
import { StatusDotPill } from "@/features/moderation/components/status-dot-pill";
import { formatChatbotCount, formatTokens, modelInitials } from "../format";
import type { AdminModel } from "../types";

type ModelModalProps = {
  open: boolean;
  onClose: () => void;
  /** Rendered only while open, so its state resets each time. */
  children: React.ReactNode;
};

/** HeroUI pop-up shell used by every pop-up on the models page. */
export function ModelModal({ open, onClose, children }: ModelModalProps) {
  return (
    <Modal.Backdrop
      variant="blur"
      className="backdrop-blur-xs"
      isOpen={open}
      onOpenChange={(next) => !next && onClose()}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="bg-card text-ink rounded-card max-w-xl p-8 sm:w-xl">
          <Modal.CloseTrigger
            aria-label="Close"
            className="border-line text-ink hover:bg-subtle rounded-pill end-8 top-8 size-10 border"
          />
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Title and the line under it. */
export function ModelModalHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Modal.Header className="gap-1 pe-14">
      {/* Only the size class here: HeroUI's class merge would drop it next to a color class. */}
      <Modal.Heading className="text-h4">{title}</Modal.Heading>
      <p className="text-p4 text-ink-body">{description}</p>
    </Modal.Header>
  );
}

/** Grey box with the model, its details and its status. */
export function ModelBox({ model }: { model: AdminModel }) {
  return (
    <div className="bg-subtle rounded-small flex flex-wrap items-center justify-between gap-4 px-4 py-3">
      <div className="flex items-center gap-3">
        <Avatar size="lg">
          <AvatarFallback className="bg-inverse text-on-inverse text-c2 font-bold">
            {modelInitials(model.name)}
          </AvatarFallback>
        </Avatar>
        <span className="flex flex-col">
          <span className="text-p3 text-ink font-bold">{model.name}</span>
          <span className="text-c1 text-ink-secondary">
            {MODEL_TYPE_LABEL[model.type]} · {formatTokens(model.contextTokens)}
            {/* Hidden while the API does not send the count. */}
            {model.chatbotCount !== null &&
              ` · used by ${formatChatbotCount(model.chatbotCount)}`}
          </span>
        </span>
      </div>
      <StatusDotPill tone={MODEL_STATUS_TONE[model.status]}>
        {MODEL_STATUS_LABEL[model.status]}
      </StatusDotPill>
    </div>
  );
}
