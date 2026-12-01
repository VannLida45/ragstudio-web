"use client";

import { useEffect, useId, useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioCard } from "@/components/ui/radio-card";
import { RadioGroup } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  REPORT_COMMENT_MAX,
  REPORT_REASONS,
  type ReportReason,
} from "@/constants/guest-chat";
import { cn } from "@/lib/utils";

const BUTTON_CLASS = "rounded-pill text-btn-sm h-11 px-5 font-bold";

type ReportDialogProps = {
  open: boolean;
  onCancel: () => void;
  onSubmit: (reason: ReportReason, comment: string) => void;
  /** Narrower box, so it fits inside the web widget panel. */
  compact?: boolean;
};

/** Lets a guest tell the owner that an answer is wrong. One report per answer. */
export function ReportDialog({
  open,
  onCancel,
  onSubmit,
  compact = false,
}: ReportDialogProps) {
  const commentId = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [comment, setComment] = useState("");

  // Start empty every time the dialog opens.
  useEffect(() => {
    if (open) {
      setReason(null);
      setComment("");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className={compact ? "max-w-sm p-5" : undefined}>
        <DialogHeader className="gap-4">
          <div className="flex items-center gap-3">
            <span className="bg-danger-tint text-danger-text rounded-pill flex size-9 shrink-0 items-center justify-center">
              <Flag aria-hidden className="size-4" />
            </span>
            <DialogTitle>Report this answer</DialogTitle>
          </div>
          <DialogDescription className="text-ink-secondary">
            Tell the chatbot owner what&apos;s wrong. Your question and this
            answer will be shared with them so they can fix it.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="mt-5">
          <legend className="text-p4 text-ink mb-2">Reason</legend>
          <RadioGroup
            className="gap-2"
            value={reason ?? ""}
            onValueChange={(v) => setReason(v as ReportReason)}
          >
            {REPORT_REASONS.map((r) => (
              <RadioCard
                key={r.value}
                value={r.value}
                checked={reason === r.value}
                label={r.label}
                description={r.description}
              />
            ))}
          </RadioGroup>
        </fieldset>

        <div className="mt-4">
          <label htmlFor={commentId} className="text-p4 text-ink mb-2 block">
            Comment{" "}
            <span className="text-ink-secondary font-normal">(optional)</span>
          </label>
          <Textarea
            id={commentId}
            rows={4}
            className="bg-page resize-none"
            placeholder="Add details that help the owner fix this answer..."
            value={comment}
            maxLength={REPORT_COMMENT_MAX}
            onChange={(e) => setComment(e.target.value)}
          />
          <p className="text-c1 text-ink-muted mt-1 text-right">
            {comment.length}/{REPORT_COMMENT_MAX}
          </p>
        </div>

        <DialogFooter className="mt-2 gap-3">
          <Button
            variant="ghost"
            className={cn(BUTTON_CLASS, "bg-muted text-ink")}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            className={BUTTON_CLASS}
            disabled={!reason}
            onClick={() => reason && onSubmit(reason, comment.trim())}
          >
            Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
