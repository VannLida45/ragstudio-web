"use client";

import { useCallback, useState } from "react";
import { Toast, ToastQueue } from "@heroui/react";
import { CircleCheck, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AccountToastData = {
  tone: "success" | "danger";
  title: string;
  description?: string;
};

/** How long a toast stays open, in ms. */
const TOAST_TIMEOUT = 5000;

/**
 * Toast queue for one screen: `show({...})` opens a toast, it closes by itself.
 * Each screen has its own HeroUI queue, so no app-wide ToastProvider is needed.
 */
export function useAccountToast() {
  const [toast] = useState(() => new ToastQueue<AccountToastData>({ maxVisibleToasts: 1 }));
  const close = useCallback(() => toast.clear(), [toast]);
  const show = useCallback(
    (data: AccountToastData) => {
      // One toast at a time: a new one replaces the old one.
      toast.clear();
      toast.add(data, { timeout: TOAST_TIMEOUT });
    },
    [toast],
  );
  return { toast, show, close };
}

/** Green (success) or red (danger) HeroUI toast at the top center of the screen. */
export function AccountToast({
  toast,
  onClose,
  closeLabel = "Close",
}: {
  toast: ToastQueue<AccountToastData>;
  onClose: () => void;
  /**
   * Name of the X button for screen readers. English by default: this toast
   * is also used on guest pages, which have no translated text.
   */
  closeLabel?: string;
}) {
  return (
    // 576px wide, same as the old max-w-xl box.
    <Toast.Provider queue={toast} placement="top" width={576}>
      {({ toast: item }) => {
        const { tone, title, description } = item.content;
        const danger = tone === "danger";
        const Icon = danger ? TriangleAlert : CircleCheck;

        return (
          <Toast
            toast={item}
            variant={tone}
            // Outline is an inset ring, not a border: HeroUI sets the toast height from
            // scrollHeight (which leaves out borders), so a border would eat 2px of padding.
            className={cn(
              "rounded-card-sm shadow-elevated items-center gap-4 px-6 py-4 ring-1 ring-inset",
              danger
                ? "bg-danger-tint text-danger-text ring-danger-text/30"
                : "bg-success-tint text-success-text ring-success-text/30",
            )}
          >
            {/* Icon and close button are centered on the text block (title + description). */}
            <Toast.Indicator className="size-6 p-0 text-current">
              <Icon aria-hidden className="size-6" />
            </Toast.Indicator>
            <Toast.Content className="min-w-0 self-center">
              {/* Classes go in `render` with our cn(). HeroUI's own className merge
                  does not know our tokens and drops text-s2 when text-current is also set.
                  font-bold and leading-6: HeroUI's font-medium and leading-5 would win
                  over the weight and line height of text-s2. */}
              <Toast.Title
                render={(props) => (
                  <span
                    {...props}
                    className={cn(props.className, "text-s2 text-current font-bold leading-6")}
                  />
                )}
              >
                {title}
              </Toast.Title>
              {description && (
                <Toast.Description
                  render={(props) => (
                    <span {...props} className={cn(props.className, "text-p2 text-current")} />
                  )}
                >
                  {description}
                </Toast.Description>
              )}
            </Toast.Content>
            <Toast.CloseButton
              aria-label={closeLabel}
              onPress={onClose}
              // -my-1: the 32px button does not make a title-only toast taller than its 24px line.
              className="rounded-tag pointer-events-auto static -my-1 size-8 border-0 bg-transparent text-current opacity-100 hover:bg-current/10 sm:bg-transparent"
            >
              <X aria-hidden className="size-5" />
            </Toast.CloseButton>
          </Toast>
        );
      }}
    </Toast.Provider>
  );
}
