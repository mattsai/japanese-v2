"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { RoundResult } from "@/features/study-core/exam";
import type { ExamQuestion } from "@/features/study-core/types";
import { ChoiceGrid } from "@/features/ui/ChoiceGrid";
import { FitText } from "@/features/ui/FitText";
import { JaNoWrap } from "@/features/ui/JaNoWrap";
import { ProgressBar } from "@/features/ui/ProgressBar";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";
import { celebrate, haptic } from "@/features/ui/feedback";
import { examReducer, initExamState, isFinished, toResult } from "./examReducer";

export function ExamScreen({
  round,
  onAnswer,
  onFinish,
  onExit,
}: {
  round: ExamQuestion[];
  onAnswer(itemId: string, correct: boolean): void;
  onFinish(result: RoundResult): void;
  onExit(): void;
}) {
  const [state, dispatch] = useReducer(examReducer, round, initExamState);
  const [hintShown, setHintShown] = useState(false);
  // Guards side effects against a double tap landing before the re-render (the reducer alone can't).
  const answeredKey = useRef<string | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    if (!isFinished(state) || finished.current) return;
    finished.current = true;
    onFinish(toResult(state));
  }, [state, onFinish]);

  const q = state.round[state.index];
  if (!q) return null;

  // Retries don't grow the total: progress counts first attempts over the original round.
  const total = round.length;
  const done = Object.keys(state.firstAttempt).length;
  const answered = state.picked !== null;
  const wrong = answered && state.picked !== q.correctChoiceId;
  const showReading = q.direction === "conjugate" || hintShown || answered;

  function pick(choiceId: string) {
    if (state.picked !== null || answeredKey.current === q.key) return;
    answeredKey.current = q.key;
    const correct = choiceId === q.correctChoiceId;
    dispatch({ type: "pick", choiceId });
    onAnswer(q.itemId, correct);
    haptic(correct ? "success" : "error");
    if (correct && (state.streak + 1) % 5 === 0) celebrate();
  }

  function next() {
    setHintShown(false);
    dispatch({ type: "next" });
  }

  return (
    <div className="flex flex-col gap-4 pb-56">
      <div className="flex items-center gap-3">
        <span className="text-sm font-extrabold whitespace-nowrap text-ink-soft">
          {Math.min(answered || q.isRetry ? done : done + 1, total)} / {total}
        </span>
        <div className="flex-1">
          <ProgressBar value={done} max={total} />
        </div>
        <button
          type="button"
          data-testid="btn-exit"
          onClick={onExit}
          className="rounded-full px-2 py-1 text-sm font-extrabold whitespace-nowrap text-ink-soft"
        >
          ✕ Salir
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={q.key}
          initial={{ x: 60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -60, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="flex flex-col gap-4"
        >
          <motion.div
            animate={wrong ? { x: [0, -12, 12, -8, 8, 0] } : { x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <PuffyCard className="flex flex-col items-center gap-2 px-5 py-6 text-center">
              <div data-testid="exam-question" className="flex w-full flex-col items-center gap-2">
                {q.isRetry && <span className="text-xs font-extrabold text-pink-ink">🔁 Otra vez</span>}
                {q.badges.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {q.badges.map((b) => (
                      <span key={b.label} className="rounded-full bg-chip px-2.5 py-1 text-xs font-bold text-ink-soft">
                        {b.label}: {b.value}
                      </span>
                    ))}
                  </div>
                )}
                <div className="w-full font-extrabold">
                  {q.promptLang === "ja" ? (
                    <FitText text={q.prompt} max={44} min={22} />
                  ) : (
                    <span className="text-2xl">{q.prompt}</span>
                  )}
                </div>
                {showReading && (q.promptReading || q.promptRomaji) && (
                  <p className="text-sm font-bold text-ink-soft">
                    {q.promptReading && <span className="whitespace-nowrap">{q.promptReading}</span>}
                    {q.promptReading && q.promptRomaji && " · "}
                    {q.promptRomaji && <span className="whitespace-nowrap">{q.promptRomaji}</span>}
                  </p>
                )}
                {hintShown && !answered && <p className="text-sm text-ink-soft">💡 <JaNoWrap text={q.hint} /></p>}
              </div>
            </PuffyCard>
          </motion.div>

          <ChoiceGrid choices={q.choices} correctId={q.correctChoiceId} picked={state.picked} onPick={pick} />

          {!answered && !hintShown && (
            <PuffyButton variant="plain" className="self-center" onClick={() => setHintShown(true)}>
              💡 Pista
            </PuffyButton>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {answered && (
          <motion.div
            key={`sheet-${q.key}`}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%", transition: { duration: 0.18, ease: "easeIn" } }}
            // restDelta: with % units the default (0.5) would stop the sheet ~1% (2px) short of the edge.
            transition={{ type: "spring", stiffness: 320, damping: 30, restDelta: 0.01 }}
            data-testid="feedback-sheet"
            className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md p-3"
          >
            <PuffyCard tone={wrong ? "pink" : "mint"} className="flex flex-col gap-3 p-5">
              <p className="text-lg font-extrabold">{wrong ? (q.isRetry ? "Casi… ¡sigue practicando!" : "Casi… ¡la verás otra vez!") : "¡Correcto! ✨"}</p>
              <p className="text-sm leading-relaxed"><JaNoWrap text={q.explanation} /></p>
              <PuffyButton variant="primary" testId="btn-next" className="w-full" onClick={next} autoFocus>
                Siguiente →
              </PuffyButton>
            </PuffyCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
