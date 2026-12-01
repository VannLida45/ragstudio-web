"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  STARTER_QUESTIONS_MAX,
  STARTER_QUESTION_TEXT_MAX,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";

type StarterQuestionsFieldProps = {
  value: string[];
  onChange: (value: string[]) => void;
};

/**
 * Up to STARTER_QUESTIONS_MAX questions a guest can tap to start the chat.
 * Drag the handle to reorder, or focus it and use the arrow keys.
 */
export function StarterQuestionsField({
  value,
  onChange,
}: StarterQuestionsFieldProps) {
  const t = useTranslations("configuration.starter");
  const listRef = useRef<HTMLUListElement>(null);
  // Row being dragged, and the row to focus after "Add question".
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const isFull = value.length >= STARTER_QUESTIONS_MAX;

  useEffect(() => {
    if (focusIndex === null) return;
    listRef.current
      ?.querySelector<HTMLInputElement>(`#starter-question-${focusIndex}`)
      ?.focus();
    setFocusIndex(null);
  }, [focusIndex]);

  function add() {
    if (isFull) return;
    onChange([...value, ""]);
    setFocusIndex(value.length);
  }

  /** Rewrites one question that was already added. */
  function update(index: number, question: string) {
    onChange(value.map((old, i) => (i === index ? question : old)));
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  /**
   * An empty question cannot be saved, so clearing one and leaving the box
   * removes it. Anything else is trimmed.
   */
  function finishEditing(index: number) {
    const question = value[index]?.trim();
    if (question === undefined) return;
    if (question === "") remove(index);
    else update(index, question);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <span id="starter-questions-label" className="text-p4 text-ink font-bold">
          {t("label")}
        </span>
        <p className="text-c1 text-ink-secondary">
          {t("hint", { max: STARTER_QUESTIONS_MAX })}
        </p>
      </div>

      {value.length > 0 && (
        <ul
          ref={listRef}
          aria-labelledby="starter-questions-label"
          className="flex flex-col gap-3"
        >
          {/* The key is the position, not the text: keying on the text would
              rebuild the box on every keystroke and lose the cursor. */}
          {value.map((question, index) => (
            <li
              key={index}
              onDragOver={(event) => {
                if (dragFrom === null) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragFrom !== null) move(dragFrom, index);
                setDragFrom(null);
              }}
              className={`flex items-center gap-2 ${dragFrom === index ? "opacity-50" : ""}`}
            >
              <button
                type="button"
                draggable
                aria-label={t("reorder", { number: index + 1 })}
                onDragStart={(event) => {
                  setDragFrom(index);
                  event.dataTransfer.effectAllowed = "move";
                  // Show the whole row while dragging, not only the handle.
                  const row = event.currentTarget.closest("li");
                  if (row) event.dataTransfer.setDragImage(row, 0, 0);
                }}
                onDragEnd={() => setDragFrom(null)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                    event.preventDefault();
                    const to = event.key === "ArrowUp" ? index - 1 : index + 1;
                    move(index, to);
                    // Keep the focus on the handle of the row that moved.
                    requestAnimationFrame(() =>
                      listRef.current
                        ?.querySelectorAll<HTMLButtonElement>("[draggable]")
                        [Math.max(0, Math.min(to, value.length - 1))]?.focus(),
                    );
                  }
                }}
                className="text-ink-muted hover:text-ink rounded-xs inline-flex size-6 shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
              >
                <GripVertical className="size-5" aria-hidden />
              </button>

              <Input
                id={`starter-question-${index}`}
                aria-label={t("question", { number: index + 1 })}
                value={question}
                maxLength={STARTER_QUESTION_TEXT_MAX}
                placeholder={t("placeholder")}
                onChange={(event) => update(index, event.target.value)}
                onBlur={() => finishEditing(index)}
                onKeyDown={(event) => {
                  // Enter only leaves the box, it does not submit the form.
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.currentTarget.blur();
                  }
                }}
                className="rounded-input border-line bg-card text-p3 text-ink h-14 flex-1"
              />

              <button
                type="button"
                aria-label={t("remove", { number: index + 1 })}
                // Keep the input's blur from removing a row first and
                // shifting which row this button points at.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => remove(index)}
                className="rounded-small border-line bg-subtle text-ink hover:text-danger-text inline-flex size-12 shrink-0 items-center justify-center border transition-colors"
              >
                <X className="size-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!isFull && (
        <button
          type="button"
          onClick={add}
          className="text-p4 text-ink self-start underline underline-offset-4 hover:no-underline"
        >
          {t("add", { used: value.length, max: STARTER_QUESTIONS_MAX })}
        </button>
      )}
    </div>
  );
}
