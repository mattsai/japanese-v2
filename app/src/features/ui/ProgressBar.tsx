"use client";

import { motion } from "motion/react";

export function ProgressBar({ value, max }: { value: number; max: number }) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-3 overflow-hidden rounded-[9px] bg-white shadow-[0_0_0_2px_var(--color-outline)]"
    >
      <motion.div
        className="h-full origin-left rounded-[9px] bg-linear-to-r from-accent-soft to-accent"
        initial={false}
        animate={{ scaleX: ratio }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      />
    </div>
  );
}
