"use client";

import { PhotoFrame } from "@/components/icons/photo-frame";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";
import { AccountDialogClose } from "./account-dialog-close";

/** Shows my profile photo in a large size. Opens when the small photo is clicked. */
export function PhotoPreviewDialog({
  open,
  name,
  photoUrl,
  onClose,
}: {
  open: boolean;
  /** My name, read out with the photo. */
  name: string;
  photoUrl: string | null;
  onClose: () => void;
}) {
  const t = useTranslations("account.photo");

  return (
    <Dialog open={open && !!photoUrl} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-md p-9">
        <DialogTitle className="text-h5 pr-10">{t("previewTitle")}</DialogTitle>
        <DialogDescription className="sr-only">{name}</DialogDescription>
        {photoUrl && (
          // The photo is a circle, so it sits inside a ring of loose arcs.
          <div className="relative mx-auto mt-6 aspect-square w-full max-w-80">
            <PhotoFrame className="text-ink absolute inset-0 size-full" />
            <Avatar className="absolute inset-8 size-auto">
              <AvatarImage src={photoUrl} alt={name} className="object-cover" />
            </Avatar>
          </div>
        )}
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}
