"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { Button as HeroButton, Slider } from "@heroui/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import {
  AVATAR_ROUTE,
  PHOTO_ERROR_MESSAGES,
  PHOTO_MAX_BYTES,
  PHOTO_OUTPUT_SIZE,
  PHOTO_TYPES,
  type PhotoErrorCode,
} from "@/constants/account";
import { uploadPhoto } from "@/features/account/api";
import { formatBytes, initials } from "@/features/account/format";
import { buttonStyles } from "@/features/account/styles";
import { AccountDialogClose } from "./account-dialog-close";

/** Size (px) of the crop circle on screen. */
const CIRCLE = 240;
const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const PREVIEW_SIZES = [72, 52, 36];

/** Zoom out / zoom in icon buttons. */
const zoomButton = "text-ink-secondary hover:text-ink rounded-tag size-9 hover:bg-transparent";

type Picked = { file: File; url: string; width: number; height: number };
type Crop = { x: number; y: number; zoom: number };

const START_CROP: Crop = { x: 0, y: 0, zoom: ZOOM_MIN };

/** Step 1: choose a JPG/PNG. Step 2: move and zoom it inside the circle, then save. */
export function ChangePhotoDialog({
  open,
  name,
  photoUrl,
  onClose,
  onSaved,
  onSignedOut,
  isDemo = false,
}: {
  open: boolean;
  name: string;
  photoUrl: string | null;
  onClose: () => void;
  onSaved: (url: string | null) => void;
  /** The session ended while saving: the page asks to sign in again. */
  onSignedOut: () => void;
  /** Demo mode has no real token, so saving keeps the mock. */
  isDemo?: boolean;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [crop, setCrop] = useState<Crop>(START_CROP);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Start fresh every time the dialog opens.
  useEffect(() => {
    if (open) {
      setPicked(null);
      setError(null);
    }
  }, [open]);

  // Free the old preview URL when the photo changes or the dialog closes.
  useEffect(() => {
    return () => {
      if (picked) URL.revokeObjectURL(picked.url);
    };
  }, [picked]);

  function pick(file: File | undefined) {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setError(t("errors.photo.UNSUPPORTED_AVATAR_TYPE"));
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      setError(
        t("photo.tooLarge", {
          size: formatBytes(file.size),
          limit: formatBytes(PHOTO_MAX_BYTES),
        }),
      );
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setError(null);
      setCrop(START_CROP);
      setPicked({ file, url, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(t("photo.cantOpen"));
    };
    img.src = url;
  }

  async function save() {
    if (!picked) return;
    setSaving(true);
    setError(null);
    const dataUrl = await renderCrop(picked, crop);

    // MOCK: demo mode has no real token, so it only pretends to upload.
    if (isDemo) {
      const url = await uploadPhoto(dataUrl);
      setSaving(false);
      onSaved(url);
      onClose();
      return;
    }

    const result = await sendPhoto(dataUrl);
    setSaving(false);
    if ("errorCode" in result) {
      if (result.errorCode === "UNAUTHENTICATED") {
        onSignedOut();
        return;
      }
      setError(t(`errors.photo.${result.errorCode}`));
      return;
    }
    onSaved(result.photoUrl);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-2xl p-9">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-h5">
            {picked ? t("photo.cropTitle") : t("photo.title")}
          </DialogTitle>
          <DialogDescription>
            {picked
              ? t("photo.cropDescription")
              : t("photo.description", { size: formatBytes(PHOTO_MAX_BYTES) })}
          </DialogDescription>
        </DialogHeader>

        {picked ? (
          <>
            <Cropper picked={picked} crop={crop} onChange={setCrop} />
            {error && (
              <p role="alert" className="text-p3 text-danger-text mt-4">
                {error}
              </p>
            )}
          </>
        ) : (
          <>
            <DropZone onFile={pick} error={error} />
            <div className="mt-6 flex items-center gap-4">
              <Avatar className="size-14">
                {photoUrl && <AvatarImage src={photoUrl} alt="" />}
                <AvatarFallback className="bg-muted text-p4 text-ink">
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <p className="text-p3 text-ink-body">
                {t("photo.current")}
              </p>
            </div>
          </>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {picked && (
            <label className="text-p4 text-ink border-line-strong mr-auto cursor-pointer border-b pb-0.5 focus-within:outline-2">
              {t("photo.chooseAnother")}
              <input
                type="file"
                accept={PHOTO_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <div className="ml-auto flex gap-3">
            {picked && (
              <Button
                type="button"
                onClick={onClose}
                className={cn(buttonStyles.outline, "text-btn-md h-11 px-7")}
              >
                {tCommon("actions.cancel")}
              </Button>
            )}
            <Button
              type="button"
              onClick={save}
              disabled={!picked || saving}
              className={cn(buttonStyles.primary, "text-btn-md h-11 px-7")}
            >
              {saving ? tCommon("actions.saving") : t("photo.save")}
            </Button>
          </div>
        </div>
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Uploads the cropped photo through our own route (a file is too big for a
 * server action). Returns the new photo address, or why it failed.
 */
async function sendPhoto(
  dataUrl: string,
): Promise<{ photoUrl: string | null } | { errorCode: PhotoErrorCode | "UNAUTHENTICATED" }> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const form = new FormData();
    form.append("file", blob, "photo.png");
    const response = await fetch(AVATAR_ROUTE, { method: "PUT", body: form });
    const body = (await response.json().catch(() => ({}))) as {
      photoUrl?: string | null;
      errorCode?: string;
    };
    if (response.ok) return { photoUrl: body.photoUrl ?? null };
    if (response.status === 401) return { errorCode: "UNAUTHENTICATED" };
    const code = body.errorCode ?? "";
    return {
      errorCode: code in PHOTO_ERROR_MESSAGES ? (code as PhotoErrorCode) : "PHOTO_SAVE_FAILED",
    };
  } catch {
    // The upload never reached our server, such as when the network is down.
    return { errorCode: "PHOTO_SAVE_FAILED" };
  }
}

/** Dashed box: drop a photo here, or click "Choose file". */
function DropZone({
  onFile,
  error,
}: {
  onFile: (file: File | undefined) => void;
  error: string | null;
}) {
  const t = useTranslations("account.photo");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onFile(e.dataTransfer.files[0]);
      }}
      className={cn(
        "rounded-card-sm mt-7 flex flex-col items-center border-2 border-dashed px-6 py-14 text-center transition-colors",
        dragging ? "border-line-strong bg-selected-tint" : "border-line-dashed bg-subtle",
      )}
    >
      <span
        aria-hidden
        className="bg-card text-ink rounded-pill flex size-16 items-center justify-center"
      >
        <Upload className="size-7" />
      </span>
      <p className="text-s1 text-ink mt-5">{t("dragHere")}</p>
      <p className="text-p3 text-ink-body mt-1">{t("orChoose")}</p>
      <Button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(buttonStyles.primary, "mt-5 h-11 px-8")}
      >
        {t("chooseFile")}
      </Button>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label={t("chooseLabel")}
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="text-p3 text-danger-text mt-4">
          {error}
        </p>
      )}
    </div>
  );
}

/** Size of the photo on screen so it always covers the circle. */
function displaySize(picked: Picked, zoom: number) {
  const scale = (CIRCLE / Math.min(picked.width, picked.height)) * zoom;
  return { width: picked.width * scale, height: picked.height * scale };
}

/** Keeps the circle fully covered by the photo. */
function clamp(picked: Picked, crop: Crop): Crop {
  const { width, height } = displaySize(picked, crop.zoom);
  const maxX = (width - CIRCLE) / 2;
  const maxY = (height - CIRCLE) / 2;
  return {
    zoom: crop.zoom,
    x: Math.max(-maxX, Math.min(maxX, crop.x)),
    y: Math.max(-maxY, Math.min(maxY, crop.y)),
  };
}

/** Photo placed inside a box of `size` px, using the same crop as the big circle. */
function CroppedImage({
  picked,
  crop,
  size,
}: {
  picked: Picked;
  crop: Crop;
  size: number;
}) {
  const ratio = size / CIRCLE;
  const { width, height } = displaySize(picked, crop.zoom);
  return (
    // A blob URL from the user's own device, so next/image is not used here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={picked.url}
      alt=""
      draggable={false}
      className="pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none"
      style={{
        width: width * ratio,
        height: height * ratio,
        transform: `translate(calc(-50% + ${crop.x * ratio}px), calc(-50% + ${crop.y * ratio}px))`,
      }}
    />
  );
}

function Cropper({
  picked,
  crop,
  onChange,
}: {
  picked: Picked;
  crop: Crop;
  onChange: (crop: Crop) => void;
}) {
  const t = useTranslations("account.photo");
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null);

  function setZoom(zoom: number) {
    onChange(clamp(picked, { ...crop, zoom }));
  }

  // Arrow keys move the photo too, for keyboard users.
  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 20 : 5;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    onChange(clamp(picked, { ...crop, x: crop.x + move[0], y: crop.y + move[1] }));
  }

  return (
    <>
      <div
        role="application"
        aria-label={t("positionLabel")}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, crop };
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (!start) return;
          onChange(
            clamp(picked, {
              ...start.crop,
              x: start.crop.x + e.clientX - start.x,
              y: start.crop.y + e.clientY - start.y,
            }),
          );
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className="bg-toast rounded-card-sm relative mt-7 h-72 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
      >
        <CroppedImage picked={picked} crop={crop} size={CIRCLE} />

        {/* Dark cover with a round hole: the part outside the circle is not saved. */}
        <svg
          aria-hidden
          width={2000}
          height={2000}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 fill-black/50"
        >
          <path
            fillRule="evenodd"
            d={`M0 0h2000v2000H0z M${1000 - CIRCLE / 2} 1000a${CIRCLE / 2} ${CIRCLE / 2} 0 1 0 ${CIRCLE} 0a${CIRCLE / 2} ${CIRCLE / 2} 0 1 0 ${-CIRCLE} 0z`}
          />
        </svg>
        <div
          aria-hidden
          className="rounded-pill pointer-events-none absolute top-1/2 left-1/2 size-60 -translate-x-1/2 -translate-y-1/2 border-2 border-white"
        />

        <span className="bg-card text-c2 text-ink rounded-pill absolute top-4 left-4 max-w-xs truncate px-4 py-1.5">
          {picked.file.name} · {formatBytes(picked.file.size)}
        </span>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <HeroButton
          isIconOnly
          variant="ghost"
          aria-label={t("zoomOut")}
          onPress={() => setZoom(Math.max(ZOOM_MIN, crop.zoom - 0.25))}
          className={zoomButton}
        >
          <ZoomOut aria-hidden className="size-5" />
        </HeroButton>
        <Slider
          aria-label={t("zoom")}
          minValue={ZOOM_MIN}
          maxValue={ZOOM_MAX}
          step={0.01}
          value={crop.zoom}
          onChange={(zoom) => setZoom(zoom as number)}
          className="flex-1"
        >
          <Slider.Track className="bg-muted rounded-pill data-[fill-start=true]:border-s-inverse h-1.5">
            <Slider.Fill className="bg-inverse" />
            <Slider.Thumb className="bg-inverse rounded-pill size-5 after:hidden" />
          </Slider.Track>
        </Slider>
        <HeroButton
          isIconOnly
          variant="ghost"
          aria-label={t("zoomIn")}
          onPress={() => setZoom(Math.min(ZOOM_MAX, crop.zoom + 0.25))}
          className={zoomButton}
        >
          <ZoomIn aria-hidden className="size-5" />
        </HeroButton>
        <HeroButton
          isIconOnly
          variant="outline"
          aria-label={t("reset")}
          onPress={() => onChange(START_CROP)}
          className="border-line text-ink hover:bg-subtle rounded-pill ml-2 size-12 border"
        >
          <RotateCcw aria-hidden className="size-5" />
        </HeroButton>
      </div>

      <div className="bg-subtle rounded-card-sm mt-6 flex items-center justify-between gap-4 p-5">
        <p className="text-s2 text-ink">{t("preview")}</p>
        <div className="flex items-center gap-4">
          {PREVIEW_SIZES.map((size) => (
            <div
              key={size}
              className="rounded-pill bg-muted relative shrink-0 overflow-hidden"
              style={{ width: size, height: size }}
            >
              <CroppedImage picked={picked} crop={crop} size={size} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Draws the part inside the circle to a square PNG. */
function renderCrop(picked: Picked, crop: Crop): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const out = PHOTO_OUTPUT_SIZE;
      const ratio = out / CIRCLE;
      const { width, height } = displaySize(picked, crop.zoom);
      const canvas = document.createElement("canvas");
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas is not supported"));
      // A big photo made smaller stays smooth instead of grainy.
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        img,
        out / 2 + crop.x * ratio - (width * ratio) / 2,
        out / 2 + crop.y * ratio - (height * ratio) / 2,
        width * ratio,
        height * ratio,
      );
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = picked.url;
  });
}
