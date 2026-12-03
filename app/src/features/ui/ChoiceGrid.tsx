"use client";

import { motion } from "motion/react";
import type { ExamChoice } from "@/features/study-core/types";
import { FitText } from "./FitText";
import { MAX_JA_TWO_COLUMN } from "./fitLimits";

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
  // Long conjugations (勉強してはいけません) can't fit half a 360px screen even at the minimum size.
  const oneColumn = choices.some((c) => c.lang === "ja" && c.label.length > MAX_JA_TWO_COLUMN);
  return (
    <div className={`grid ${oneColumn ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-3"}`}>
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
            className={`puffy-sm flex ${oneColumn ? "min-h-14 py-2" : "min-h-20 py-3"} min-w-0 flex-col items-center justify-center gap-0.5 rounded-3xl px-2 font-extrabold transition-colors ${tone} ${answered && !isCorrect && !isWrongPick ? "opacity-60" : ""}`}
          >
            {c.lang === "ja" ? (
              <FitText text={c.label} max={28} min={16} />
            ) : (
              // "interesante/divertido" has no break point: allow one after "/", and inside words as a last resort.
              <span className="max-w-full text-sm leading-tight wrap-break-word">{c.label.replaceAll("/", "/\u200b")}</span>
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
