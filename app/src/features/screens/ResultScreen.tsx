"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import type { RoundResult } from "@/features/study-core/exam";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

function message(pct: number): string {
  if (pct >= 90) return "¡Sugoi! 🎉";
  if (pct >= 60) return "¡Bien hecho!";
  return "¡Ánimo, otra vez!";
}

export function ResultScreen({
  result,
  total,
  failedLabels,
  onRetryWrong,
  onAgain,
  onHome,
}: {
  result: RoundResult;
  total: number;
  /** Display labels for result.wrongItemIds (same order); falls back to the ids. */
  failedLabels?: string[];
  onRetryWrong(): void;
  onAgain(): void;
  onHome(): void;
}) {
  const pct = total > 0 ? Math.round((result.correct / total) * 100) : 0;
  const shown = useMotionValue(0);
  const shownText = useTransform(shown, (v) => `${Math.round(v)}%`);

  useEffect(() => {
    const controls = animate(shown, pct, { duration: 1.1, ease: "easeOut" });
    return () => controls.stop();
  }, [shown, pct]);

  const failed = failedLabels ?? result.wrongItemIds;

  return (
    <PuffyCard className="flex flex-col items-center gap-4 p-6 text-center">
      <div data-testid="exam-result" className="flex flex-col items-center gap-1">
        <motion.span className="text-6xl font-extrabold text-accent">{shownText}</motion.span>
        <p className="text-xl font-extrabold">{message(pct)}</p>
        <p className="text-sm font-bold text-ink-soft">
          {result.correct} de {total} a la primera
        </p>
      </div>

      {failed.length > 0 && (
        <div className="flex w-full flex-col gap-2">
          <h3 className="text-sm font-extrabold text-pink-ink">Para repasar</h3>
          <ul className="flex flex-wrap justify-center gap-2">
            {failed.map((label, i) => (
              <li
                key={`${label}-${i}`}
                className="max-w-full truncate rounded-full bg-pink px-3 py-1 text-sm font-bold whitespace-nowrap text-pink-ink"
              >
                {label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex w-full flex-col gap-3">
        {result.wrongItemIds.length > 0 && (
          <PuffyButton variant="pink" className="w-full" onClick={onRetryWrong}>
            🔁 Repasar fallados
          </PuffyButton>
        )}
        <PuffyButton variant="primary" className="w-full" onClick={onAgain}>
          Otra ronda ✨
        </PuffyButton>
        <PuffyButton variant="plain" className="w-full" onClick={onHome}>
          Inicio
        </PuffyButton>
      </div>
    </PuffyCard>
  );
}
