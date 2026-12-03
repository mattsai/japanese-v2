"use client";

import { motion } from "motion/react";
import type { ExamChoice } from "@/features/study-core/types";
import { FitText } from "./FitText";

export function ChoiceGrid({
  choices,
  correctId,
  picked,
  onPick,
}: {
  choices: ExamChoice[];
  correctId: string;
  picked: string | null;
  onPick(id: string): void;
}) {
  const answered = picked !== null;
  return (
    <div className="grid grid-cols-2 gap-3">
      {choices.map((c) => {
        const isCorrect = answered && c.id === correctId;
        const isWrongPick = answered && c.id === picked && c.id !== correctId;
        const tone = isCorrect ? "bg-mint text-ink" : isWrongPick ? "bg-pink text-pink-ink" : "bg-cream text-ink";
        return (
          <motion.button
            key={c.id}
            type="button"
            data-testid="choice"
            aria-disabled={answered}
            onClick={() => onPick(c.id)}
            whileTap={answered ? undefined : { scale: 0.95 }}
            animate={isCorrect && c.id === picked ? { scale: [1, 1.08, 1] } : { scale: 1 }}
            transition={{ duration: 0.35 }}
            className={`puffy-sm flex min-h-20 min-w-0 flex-col items-center justify-center gap-0.5 rounded-3xl px-2 py-3 font-extrabold transition-colors ${tone} ${answered && !isCorrect && !isWrongPick ? "opacity-60" : ""}`}
          >
            {c.lang === "ja" ? (
              <FitText text={c.label} max={28} min={16} />
            ) : (
              <span className="text-sm leading-tight">{c.label}</span>
            )}
            {answered && c.sublabel && (
              <span className="max-w-full truncate text-xs font-bold opacity-75">{c.sublabel}</span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
