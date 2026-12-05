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
  reveal = true,
}: {
  choices: ExamChoice[];
  correctId: string;
  picked: string | null;
  onPick(id: string): void;
  /** false (real exam): only mark the pick, never show which answer was right. */
  reveal?: boolean;
}) {
  const answered = picked !== null;
  // Long conjugations (勉強してはいけません) can't fit half a 360px screen even at the minimum size.
  const oneColumn = choices.some((c) => c.lang === "ja" && c.label.length > MAX_JA_TWO_COLUMN);
  return (
    <div className={`grid ${oneColumn ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-3"}`}>
      {choices.map((c, i) => {
        const isCorrect = reveal && answered && c.id === correctId;
        const isWrongPick = reveal && answered && c.id === picked && c.id !== correctId;
        const isBlindPick = !reveal && c.id === picked;
        const dim = answered && !isCorrect && !isWrongPick && !isBlindPick;
        const tone = isBlindPick ? "bg-accent-strong text-white" : isCorrect ? "bg-mint text-ink" : isWrongPick ? "bg-pink text-pink-ink" : "bg-cream text-ink";
        return (
          <motion.button
            key={c.id}
            type="button"
            data-testid="choice"
            aria-disabled={answered}
            onClick={() => onPick(c.id)}
            whileTap={answered ? undefined : { scale: 0.95 }}
            // Staggered pop-in per question; bounce on the right pick. Opacity lives here (not a class) so it can animate.
            initial={{ opacity: 0, y: 14, scale: 0.9 }}
            animate={{
              opacity: dim ? 0.75 : 1,
              y: 0,
              scale: isCorrect && c.id === picked ? [1, 1.12, 0.97, 1] : 1,
            }}
            // scale gets a tween: springs only take two keyframes (motion throws in dev otherwise).
            transition={{ type: "spring", stiffness: 420, damping: 20, delay: answered ? 0 : i * 0.05, scale: { duration: 0.45 } }}
            className={`puffy-sm flex ${oneColumn ? "min-h-14 py-2" : "min-h-20 py-3"} min-w-0 flex-col items-center justify-center gap-0.5 rounded-3xl px-2 font-extrabold transition-colors relative ${tone}`}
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
            {isCorrect && c.id === picked && <Sparkles />}
          </motion.button>
        );
      })}
    </div>
  );
}

const SPARKS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);

/** Little burst of stars flying out of the right answer. */
function Sparkles() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {SPARKS.map((a, i) => (
        <motion.span
          key={i}
          className={`absolute text-sm ${i % 2 ? "text-pink-ink" : "text-accent"}`}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x: Math.cos(a) * 70, y: Math.sin(a) * 46, scale: [0, 1.3, 0.6], opacity: [1, 1, 0], rotate: 180 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          {i % 2 ? "♥" : "✦"}
        </motion.span>
      ))}
    </span>
  );
}
