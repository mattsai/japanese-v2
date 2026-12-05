"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import type { RoundResult } from "@/features/study-core/exam";
import type { ExamMode } from "@/features/study-core/types";

/** ponytail: a single pass mark; the real JLPT also has per-section minimums, add them if this grows into a full mock. */
export const PASS_PCT = 60;
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

function message(pct: number): string {
  if (pct >= 90) return "¡Sugoi! 🎉";
  if (pct >= 60) return "¡Bien hecho!";
  return "¡Ánimo, otra vez!";
}

export function ResultScreen({
  result,
  mode = "practice",
  total,
  failedLabels,
  onRetryWrong,
  onAgain,
  onHome,
}: {
  result: RoundResult;
  mode?: ExamMode;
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
        {mode === "real" ? (
          <motion.p
            data-testid="exam-verdict"
            initial={{ scale: 0, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 12, delay: 1.1 }}
            className={`rounded-full px-4 py-1 text-xl font-extrabold ${pct >= PASS_PCT ? "bg-mint text-ink" : "bg-pink text-pink-ink"}`}
          >
            {pct >= PASS_PCT ? "合格 ¡Aprobado! 🎉" : `不合格 · Suspenso (necesitas ${PASS_PCT}%)`}
          </motion.p>
        ) : (
          <p className="text-xl font-extrabold">{message(pct)}</p>
        )}
        <p className="text-sm font-bold text-ink-soft">
          {result.correct} de {total} a la primera
        </p>
      </div>

      {(result.byKind?.length ?? 0) > 1 && (
        <div data-testid="exam-breakdown" className="flex w-full flex-col gap-2">
          <h3 className="text-sm font-extrabold text-ink-soft">Por tipo</h3>
          {[...result.byKind!]
            .sort((a, b) => a.correct / a.total - b.correct / b.total)
            .map((k, i) => {
              const p = Math.round((k.correct / k.total) * 100);
              return (
                <div key={k.kind} className="flex items-center gap-2 text-left text-xs font-bold">
                  <span className="w-32 shrink-0 truncate">{k.kind}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-chip">
                    <motion.div
                      className={`h-full rounded-full ${p >= PASS_PCT ? "bg-accent" : "bg-pink-ink"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${p}%` }}
                      transition={{ duration: 0.8, delay: 0.3 + i * 0.08, ease: "easeOut" }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right whitespace-nowrap">
                    {k.correct}/{k.total}
                  </span>
                </div>
              );
            })}
        </div>
      )}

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
