"use client";

// From Lightswind UI (MIT, see lightswind.LICENSE in this folder), changed to
// use our design tokens and to work inside a form.

import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpeedDialAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

interface ExpandableSpeedDialProps {
  /** The actions to show when it is open */
  actions: SpeedDialAction[];
  /** The direction the actions open in */
  direction?: "up" | "down" | "left" | "right";
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Screen reader name of the main button */
  label?: string;
}

const SIZES = { sm: "size-10", md: "size-12", lg: "size-14" };
const ACTION_SIZES = { sm: "size-8", md: "size-10", lg: "size-12" };
const PLUS_SIZES = { sm: "size-5", md: "size-6", lg: "size-8" };

const DIRECTION_CLASSES = {
  up: "bottom-full mb-3 flex-col-reverse left-1/2 -translate-x-1/2",
  down: "top-full mt-3 flex-col left-1/2 -translate-x-1/2",
  left: "right-full mr-3 flex-row-reverse top-1/2 -translate-y-1/2",
  right: "left-full ml-3 flex-row top-1/2 -translate-y-1/2",
};

const OFFSETS = {
  up: { x: 0, y: 15 },
  down: { x: 0, y: -15 },
  left: { x: 15, y: 0 },
  right: { x: -15, y: 0 },
};

/** A + button that opens a row of small action buttons, one after another. */
export function ExpandableSpeedDial({
  actions,
  direction = "up",
  className,
  size = "md",
  label = "Open actions",
}: ExpandableSpeedDialProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isVertical = direction === "up" || direction === "down";

  const variants = (index: number) => ({
    hidden: { opacity: 0, scale: 0.5, ...OFFSETS[direction] },
    visible: {
      opacity: 1,
      scale: 1,
      x: 0,
      y: 0,
      transition: {
        type: "spring" as const,
        stiffness: 300,
        damping: 20,
        delay: index * 0.05,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.5,
      ...OFFSETS[direction],
      transition: {
        duration: 0.2,
        delay: (actions.length - 1 - index) * 0.05,
      },
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("relative z-50", className)}>
        <AnimatePresence>
          {isOpen && (
            <div
              key="actions"
              className={cn("absolute flex gap-3", DIRECTION_CLASSES[direction])}
            >
              {actions.map((action, index) => (
                <motion.button
                  key={action.label}
                  type="button"
                  variants={variants(index)}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  onClick={() => {
                    action.onClick();
                    setIsOpen(false);
                  }}
                  className={cn(
                    "group rounded-pill border-line bg-card text-ink-secondary hover:bg-subtle hover:text-ink shadow-subtle relative flex cursor-pointer items-center justify-center border transition-colors",
                    ACTION_SIZES[size],
                  )}
                  aria-label={action.label}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {action.icon}
                  <span
                    aria-hidden
                    className={cn(
                      "rounded-tag bg-inverse text-c3 text-on-inverse pointer-events-none absolute hidden px-2 py-1 whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block",
                      isVertical ? "right-full mr-3" : "bottom-full mb-3",
                    )}
                  >
                    {action.label}
                  </span>
                </motion.button>
              ))}
            </div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className={cn(
            "rounded-pill bg-muted text-ink-secondary hover:text-ink flex cursor-pointer items-center justify-center transition-colors",
            SIZES[size],
          )}
          aria-label={label}
          aria-expanded={isOpen}
          whileTap={{ scale: 0.9 }}
        >
          <motion.div
            animate={{ rotate: isOpen ? 135 : 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="flex items-center justify-center"
          >
            <Plus aria-hidden className={PLUS_SIZES[size]} />
          </motion.div>
        </motion.button>
      </div>
    </MotionConfig>
  );
}
