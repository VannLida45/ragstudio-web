"use client";

import { useState } from "react";
import { Meter, Modal, NumberField } from "@heroui/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { MODERATION_COPY, MODERATION_REASON_MAX } from "@/constants/moderation";
import { QUOTA_STEPS, USERS_COPY, USERS_SCREEN_COPY } from "@/constants/users";
import { initials } from "@/features/audit-log/format";
import { cn } from "@/lib/utils";
import { formatGb } from "../format";
import type { ApiDefaultQuota, ApiUserQuota } from "../types";
import { bytesToGb, formatBytes, gbToBytes } from "../units";

type SetQuotaModalProps = {
  open: boolean;
  /** photoUrl is null when there is no photo (initials are shown). */
  user: { name: string; email: string; photoUrl?: string | null };
  quota: ApiUserQuota;
  /** Null when the platform default could not be loaded. */
  defaultQuota: ApiDefaultQuota | null;
  /** Storage is sent in bytes. The reason is required and saved in the audit log. */
  onSave: (maxBots: number, maxStorageBytes: number, reason: string) => void;
  onCancel: () => void;
};

/** Pop-up to change one user's chatbot and storage limits. */
export function SetQuotaModal({ open, onCancel, ...rest }: SetQuotaModalProps) {
  return (
    <Modal.Backdrop
      variant="blur"
      className="backdrop-blur-xs"
      isOpen={open}
      onOpenChange={(next) => !next && onCancel()}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="bg-card text-ink rounded-card max-w-xl p-6 sm:w-xl">
          {/* Its own component, so the fields reset each time the pop-up opens. */}
          <SetQuotaForm onCancel={onCancel} {...rest} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

// HeroUI fields have no border width, a purple focus ring and an extra red outline when invalid, so all three are set here.
const groupClass =
  "rounded-input border-line bg-card data-[focus-within=true]:border-line-strong data-[invalid=true]:border-danger-text h-12 flex-1 border shadow-none ring-0 data-[invalid=true]:shadow-none data-[invalid=true]:ring-0 data-[invalid=true]:ring-offset-0 data-[invalid=true]:outline-none";
const inputClass = "text-p2 text-ink font-bold";
const stepButtonClass =
  "bg-subtle text-ink hover:bg-muted rounded-small mx-2 my-1.5 flex size-8 shrink-0 items-center justify-center";

/** The error for a new limit, if any. `used` is the usage as text, e.g. "3 chatbots". */
function quotaError(value: number, limit: number, inUse: number, used: string) {
  if (!Number.isFinite(value) || value < 0) return USERS_COPY.invalidQuota;
  // Not changed: a user already over this limit can still change the other one.
  if (value === limit) return undefined;
  if (value === 0) return USERS_COPY.quotaZero;
  if (value < inUse) return USERS_COPY.quotaBelowUsage(used);
  return undefined;
}

function SetQuotaForm({
  user,
  quota,
  defaultQuota,
  onSave,
  onCancel,
}: Omit<SetQuotaModalProps, "open">) {
  // The form works in GB, rounded to one decimal; it is sent back in bytes.
  const limitGb = Number(bytesToGb(quota.maxStorageBytes).toFixed(1));
  const usedGb = bytesToGb(quota.storageUsedBytes);
  const current = { chatbots: quota.maxBots, storageGb: limitGb };
  const inUse = { chatbots: quota.botCount, storageGb: usedGb };

  const [chatbots, setChatbots] = useState(current.chatbots);
  const [storage, setStorage] = useState(current.storageGb);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();

  const chatbotsError = quotaError(
    chatbots,
    current.chatbots,
    inUse.chatbots,
    `${inUse.chatbots} ${inUse.chatbots === 1 ? "chatbot" : "chatbots"}`,
  );
  const storageError = quotaError(
    storage,
    current.storageGb,
    inUse.storageGb,
    formatBytes(quota.storageUsedBytes),
  );
  const chatbotsOk = !chatbotsError;
  const storageOk = !storageError;
  const storagePercent =
    storageOk && storage > 0
      ? Math.min(100, Math.round((inUse.storageGb / storage) * 100))
      : 100;

  const changes = [
    chatbots !== current.chatbots &&
      `Chatbots ${current.chatbots} → ${chatbots}`,
    storage !== current.storageGb &&
      `Storage ${formatGb(current.storageGb)} → ${formatGb(storage)}`,
  ].filter(Boolean);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!chatbotsOk || !storageOk || changes.length === 0) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(MODERATION_COPY.reasonRequired);
      return;
    }
    // An unchanged storage limit is sent back exactly as it was, not rounded.
    const storageBytes =
      storage === current.storageGb ? quota.maxStorageBytes : gbToBytes(storage);
    onSave(chatbots, storageBytes, trimmed);
  }

  const defaultBots = defaultQuota?.bots.defaultValue;
  const defaultStorageGb = defaultQuota
    ? formatGb(bytesToGb(defaultQuota.storageBytes.defaultValue))
    : null;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Modal.CloseTrigger
        aria-label="Close"
        className="border-line text-ink hover:bg-subtle rounded-pill end-6 top-6 size-9 border"
      />

      <Modal.Header className="gap-3 pe-14">
        <div className="flex flex-col gap-1">
          <Modal.Heading className="text-h5">Set quota</Modal.Heading>
          <p className="text-p4 text-ink-secondary">
            Overrides the platform default for this user only.
          </p>
        </div>
        <span className="border-line rounded-pill flex w-fit items-center gap-2 border py-1 ps-1 pe-3">
          <Avatar>
            {user.photoUrl && <AvatarImage src={user.photoUrl} alt="" />}
            <AvatarFallback className="bg-inverse text-on-inverse text-c3 font-bold">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-p4 text-ink font-bold">{user.name}</span>
          <span className="text-c1 text-ink-secondary">{user.email}</span>
        </span>
      </Modal.Header>

      <QuotaField
        label="Max chatbots"
        usage={`${inUse.chatbots} in use · current limit ${current.chatbots}`}
        hint={`Any whole number, 1 or more.${defaultBots === undefined ? "" : ` New users start at ${defaultBots}.`}`}
        error={chatbotsError}
        value={chatbots}
        onChange={setChatbots}
      >
        <NumberField
          aria-label="Max chatbots"
          className="flex-1"
          value={chatbots}
          onChange={setChatbots}
          minValue={0}
          step={1}
          formatOptions={{ maximumFractionDigits: 0 }}
          isInvalid={!chatbotsOk}
        >
          {/* HeroUI gives the buttons 40px columns and clips overflow. Make them 48px (button + margin). */}
          <NumberField.Group
            className={groupClass}
            style={{ gridTemplateColumns: "3rem 1fr 3rem" }}
          >
            <NumberField.DecrementButton className={stepButtonClass} />
            <NumberField.Input className={cn(inputClass, "text-center")} />
            <NumberField.IncrementButton className={stepButtonClass} />
          </NumberField.Group>
        </NumberField>
      </QuotaField>

      <QuotaField
        label="Max storage"
        usage={`${formatBytes(quota.storageUsedBytes)} used · current limit ${formatGb(current.storageGb)}`}
        hint={
          storageOk
            ? `${formatBytes(quota.storageUsedBytes)} of ${formatGb(storage)} would be used (${storagePercent}%). Any amount above 0 GB.${defaultStorageGb ? ` New users start at ${defaultStorageGb}.` : ""}`
            : undefined
        }
        error={storageError}
        value={storage}
        onChange={setStorage}
        meter={
          storageOk && (
            <Meter
              aria-label="Storage that would be used"
              value={storagePercent}
              className="mt-1"
            >
              <Meter.Track className="bg-accent-tint rounded-pill h-1.5">
                <Meter.Fill
                  className={cn(
                    "rounded-pill",
                    storagePercent >= 100 ? "bg-danger-text" : "bg-inverse",
                  )}
                />
              </Meter.Track>
            </Meter>
          )
        }
      >
        <NumberField
          aria-label="Max storage in GB"
          className="flex-1"
          value={storage}
          onChange={setStorage}
          minValue={0}
          step={0.5}
          formatOptions={{ maximumFractionDigits: 1 }}
          isInvalid={!storageOk}
        >
          <NumberField.Group className={cn(groupClass, "flex items-center pe-4")}>
            <NumberField.Input className={cn(inputClass, "flex-1")} />
            <span className="text-p4 text-ink-muted" aria-hidden>
              GB
            </span>
          </NumberField.Group>
        </NumberField>
      </QuotaField>

      <div className="bg-subtle rounded-small px-5 py-4">
        <p className="text-eyebrow text-ink-muted font-mono uppercase">
          Changes
        </p>
        <p
          className={cn(
            "text-p4 mt-1 font-bold",
            chatbotsOk && storageOk ? "text-ink" : "text-danger-text",
          )}
        >
          {!chatbotsOk || !storageOk
            ? USERS_COPY.fixQuota
            : changes.length > 0
              ? changes.join(" · ")
              : USERS_COPY.noQuotaChanges}
        </p>
      </div>

      <FormField
        htmlFor="quota-reason"
        label="Reason"
        required
        error={reasonError}
        counter={`${reason.length}/${MODERATION_REASON_MAX}`}
        counterOver={reason.length > MODERATION_REASON_MAX}
      >
        <Textarea
          id="quota-reason"
          value={reason}
          maxLength={MODERATION_REASON_MAX}
          placeholder={USERS_SCREEN_COPY.quotaReasonPlaceholder}
          aria-invalid={Boolean(reasonError)}
          className="text-p4 min-h-16 py-2"
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(undefined);
          }}
        />
      </FormField>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          className="bg-card rounded-pill text-btn-sm h-11 px-5"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!chatbotsOk || !storageOk || changes.length === 0}
          className="bg-inverse text-on-inverse rounded-pill text-btn-sm h-11 px-5"
        >
          Save quota
        </Button>
      </div>
    </form>
  );
}

/** Label row, the error if any, the number field with quick-add buttons, then the hint. */
function QuotaField({
  label,
  usage,
  hint,
  error,
  value,
  onChange,
  meter,
  children,
}: {
  label: string;
  usage: string;
  hint?: string;
  error?: string;
  value: number;
  onChange: (value: number) => void;
  meter?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-p4 text-ink font-bold">{label}</span>
        <span className="text-c1 text-ink-secondary">{usage}</span>
      </div>
      {error && (
        <p role="alert" className="text-c1 text-danger-text">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        {children}
        {QUOTA_STEPS.map((step) => (
          <button
            key={step}
            type="button"
            aria-label={`Add ${step} to ${label.toLowerCase()}`}
            className="border-line text-btn-sm text-ink hover:bg-subtle rounded-pill flex size-12 shrink-0 items-center justify-center border transition-colors"
            onClick={() => onChange((Number.isFinite(value) ? value : 0) + step)}
          >
            +{step}
          </button>
        ))}
      </div>
      {meter}
      {!error && hint && <p className="text-c1 text-ink-secondary">{hint}</p>}
    </div>
  );
}
