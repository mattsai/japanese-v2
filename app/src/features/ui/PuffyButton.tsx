"use client";

import { motion } from "motion/react";

type Variant = "primary" | "pink" | "plain";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-white",
  pink: "bg-pink text-pink-ink",
  plain: "bg-cream text-ink-soft",
};

export function PuffyButton({
  children,
  onClick,
  variant,
  disabled = false,
  className = "",
  testId,
  autoFocus = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant: Variant;
  disabled?: boolean;
  className?: string;
  testId?: string;
  autoFocus?: boolean;
}) {
  return (
    <motion.button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className={`puffy-sm inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold tracking-wide select-none disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
}
