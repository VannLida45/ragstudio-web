"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** How many pixels one arrow key press moves the edge. */
const KEY_STEP = 24;

type ResizableOptions = {
  /** Width before the reader drags anything. */
  initial: number;
  min: number;
  max: number;
};

/**
 * Width of a panel the reader can drag wider or narrower. Dragging the left
 * edge to the left makes the panel wider, so the movement is subtracted.
 */
export function useResizableWidth({ initial, min, max }: ResizableOptions) {
  const [width, setWidth] = useState(initial);
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, width: initial });

  const clamp = useCallback(
    (value: number) => Math.min(max, Math.max(min, value)),
    [min, max],
  );

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      start.current = { x: event.clientX, width };
      setDragging(true);
    },
    [width],
  );

  useEffect(() => {
    if (!dragging) return;

    function onMove(event: PointerEvent) {
      setWidth(clamp(start.current.width - (event.clientX - start.current.x)));
    }
    function stop() {
      setDragging(false);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    // While dragging, the pointer often leaves the handle: keep the whole page
    // from selecting text and showing the wrong cursor.
    const previous = document.body.style.cursor;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      document.body.style.cursor = previous;
      document.body.style.userSelect = "";
    };
  }, [dragging, clamp]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setWidth((w) => clamp(w + KEY_STEP));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setWidth((w) => clamp(w - KEY_STEP));
      } else if (event.key === "Home") {
        event.preventDefault();
        setWidth(max);
      } else if (event.key === "End") {
        event.preventDefault();
        setWidth(min);
      }
    },
    [clamp, min, max],
  );

  return { width, dragging, min, max, onPointerDown, onKeyDown };
}

type ResizeHandleProps = ReturnType<typeof useResizableWidth> & {
  /** Says what is being resized, e.g. "Resize sources panel". */
  label: string;
  className?: string;
};

/**
 * Drag bar on the left edge of a panel. It is a real separator, so it can also
 * be moved with the arrow keys once it has focus.
 */
export function ResizeHandle({
  label,
  width,
  dragging,
  min,
  max,
  onPointerDown,
  onKeyDown,
  className,
}: ResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(width)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        "group relative w-1.5 shrink-0 cursor-col-resize touch-none",
        "focus-visible:outline-accent focus-visible:outline-2",
        className,
      )}
    >
      {/* The bar itself is thin, so a wider invisible strip catches the drag. */}
      <span aria-hidden className="absolute inset-y-0 -left-2 -right-2" />
      <span
        aria-hidden
        className={cn(
          "rounded-pill absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 transition-colors",
          dragging ? "bg-accent" : "bg-transparent group-hover:bg-line-strong",
        )}
      />
    </div>
  );
}
