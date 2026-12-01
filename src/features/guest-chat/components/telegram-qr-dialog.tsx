"use client";

import { QRCodeSVG } from "qrcode.react";
import { ArrowUpRight } from "lucide-react";
import { TelegramIcon } from "@/components/icons/telegram-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GUEST_TELEGRAM } from "@/constants/guest-chat";

/**
 * The same assistant on Telegram: a QR code to scan with a phone, and a
 * button for a reader who is already on one.
 *
 * `link` and `handle` are built by features/guest-chat/telegram.ts, which
 * only lets a real Telegram username through. Nothing here takes an address
 * straight from the API.
 *
 * The code is drawn as an SVG in the page, not fetched as an image from a QR
 * service: a reader's chat should not become a request to someone else, and
 * our img-src stays closed.
 */
export function TelegramQrDialog({
  open,
  onOpenChange,
  link,
  handle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  link: string;
  handle: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="gap-4">
          <div className="flex items-center gap-3">
            {/* The mark brings its own disc, so it needs no tinted circle
                behind it. */}
            <TelegramIcon className="size-9 shrink-0" />
            <DialogTitle>{GUEST_TELEGRAM.title}</DialogTitle>
          </div>
          <DialogDescription className="text-ink-secondary">
            {GUEST_TELEGRAM.description}
          </DialogDescription>
        </DialogHeader>

        {/*
          White behind the code on purpose, in both themes: a scanner needs
          dark modules on a light field, and our card colour is near-black in
          dark mode, which no phone would read.
        */}
        <div className="mt-5 flex flex-col items-center gap-4">
          <div className="rounded-small border-line border bg-white p-4">
            <QRCodeSVG
              value={link}
              size={184}
              level="M"
              marginSize={0}
              title={GUEST_TELEGRAM.qrAlt(handle)}
            />
          </div>
          <p className="text-p4 text-ink-body font-mono">{handle}</p>
        </div>

        <Button asChild className="rounded-pill mt-5 h-11 w-full">
          <a href={link} target="_blank" rel="noopener noreferrer">
            {GUEST_TELEGRAM.open}
            <ArrowUpRight aria-hidden className="size-4" />
            <span className="sr-only">{GUEST_TELEGRAM.opensInNewTab}</span>
          </a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
