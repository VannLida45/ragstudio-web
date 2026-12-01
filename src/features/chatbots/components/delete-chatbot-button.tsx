"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteChatbot } from "@/actions/chatbot.action";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/client";
import { chatbotErrorText } from "../error-text";
import type { ChatbotDetail } from "../types";
import { DeleteChatbotDialog } from "./chatbot-dialogs";

/** Opens the retype-to-confirm dialog from the danger zone. */
export function DeleteChatbotButton({ chatbot }: { chatbot: ChatbotDetail }) {
  const router = useRouter();
  const t = useTranslations("chatbots");
  const tError = useTranslations("chatbots.errors");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();

  return (
    <>
      <Button
        variant="destructive"
        className="rounded-pill mt-5 h-11 gap-2 px-5"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden className="size-4" />
        {t("actions.delete")}
      </Button>

      {error && (
        <p role="alert" className="text-c1 text-danger-text mt-3">
          {error}
        </p>
      )}

      <DeleteChatbotDialog
        open={open}
        chatbot={chatbot}
        busy={deleting}
        onConfirm={(confirmName) =>
          startDeleting(async () => {
            setError(null);
            const result = await deleteChatbot(chatbot.id, confirmName);
            if (result.errorCode) {
              setError(chatbotErrorText(tError, result.errorCode));
              return;
            }
            // Leave only once it is gone: this page belongs to a chatbot
            // that no longer exists.
            setOpen(false);
            router.push("/chatbots");
          })
        }
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
