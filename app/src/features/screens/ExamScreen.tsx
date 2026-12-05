"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { RoundResult } from "@/features/study-core/exam";
import type { ExamMode, ExamQuestion, TimeLimit } from "@/features/study-core/types";
import { ChoiceGrid } from "@/features/ui/ChoiceGrid";
import { JaNoWrap } from "@/features/ui/JaNoWrap";
import { ProgressBar } from "@/features/ui/ProgressBar";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";
import { QuestionCard } from "@/features/ui/QuestionCard";
import { celebrate, haptic } from "@/features/ui/feedback";
import { examReducer, initExamState, isFinished, TIMEOUT, toResult } from "./examReducer";

/** Real mode: how long the blind pick stays on screen before moving on. */
const REAL_ADVANCE_MS = 450;

export function ExamScreen({
  round,
  mode = "practice",
  timeLimit = 0,
  onAnswer,
  onFinish,
  onExit,
}: {
  round: ExamQuestion[];
  mode?: ExamMode;
  /** Seconds per question, 0 = untimed. Running out counts as a wrong answer. */
  timeLimit?: TimeLimit;
  onAnswer(itemId: string, correct: boolean): void;
  onFinish(result: RoundResult): void;
  onExit(): void;
}) {
  const [state, dispatch] = useReducer(examReducer, round, (r) => initExamState(r, mode));
  const real = mode === "real";
  const [hintLevel, setHintLevel] = useState(0);
  // Guards side effects against a double tap landing before the re-render (the reducer alone can't).
  const answeredKey = useRef<string | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    if (!isFinished(state) || finished.current) return;
    finished.current = true;
    onFinish(toResult(state));
  }, [state, onFinish]);

  // Real mode has no feedback sheet: the pick shows briefly, then the next question comes.
  const pickedNow = state.picked !== null;
  useEffect(() => {
    if (!real || !pickedNow) return;
    const t = setTimeout(() => dispatch({ type: "next" }), REAL_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [real, pickedNow, state.index]);

  const q = state.round[state.index];
  if (!q) return null;

  // Retries don't grow the total: progress counts first attempts over the original round.
  const total = round.length;
  const done = Object.keys(state.firstAttempt).length;
  const answered = state.picked !== null;
  const wrong = answered && state.picked !== q.correctChoiceId;
  // Hint ladder: 1st tap reveals the reading (kana + romaji), 2nd tap the text hint. Missing steps are skipped.
  const kanaUpFront = q.direction === "conjugate";
  const hasReadingStep = Boolean(q.promptRomaji || (!kanaUpFront && q.promptReading));
  const steps = [...(hasReadingStep ? ["reading"] : []), ...(q.hint ? ["hint"] : [])];
  const revealed = steps.slice(0, hintLevel);
  const showReading = answered || revealed.includes("reading");
  const nextStep = answered || real ? undefined : steps[hintLevel];
  const timedOut = state.picked === TIMEOUT;
  const current = Math.min(answered || q.isRetry ? done : done + 1, total);

  function pick(choiceId: string) {
    if (state.picked !== null || answeredKey.current === q.key) return;
    answeredKey.current = q.key;
    const correct = choiceId === q.correctChoiceId;
    dispatch({ type: "pick", choiceId });
    // A retry repeats a question already recorded on its first attempt: don't count it twice.
    if (!q.isRetry) onAnswer(q.itemId, correct);
    if (real) return haptic("light");
    haptic(correct ? "success" : "error");
    if (correct && (state.streak + 1) % 5 === 0) celebrate();
  }

  function next() {
    setHintLevel(0);
    dispatch({ type: "next" });
  }

  return (
    <div className="flex flex-col gap-4 pb-56">
      <div className="flex items-center gap-2">
        <span className="text-base font-extrabold whitespace-nowrap tabular-nums text-ink">
          {current} / {total}
        </span>
        <div className="min-w-8 flex-1">
          <ProgressBar value={current} max={total} />
        </div>
        <span data-testid="exam-mode-chip" className="rounded-full bg-chip px-2 py-0.5 text-xs font-extrabold whitespace-nowrap text-ink">
          {real ? "🎯 Real" : "📖 Práctica"} · {timeLimit > 0 ? `${timeLimit}s` : "🌸"}
        </span>
        <button
          type="button"
          data-testid="btn-exit"
          onClick={onExit}
          className="rounded-full px-1 py-1 text-sm font-extrabold whitespace-nowrap text-ink"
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
            {/* Gentle idle float so the card feels alive. */}
            <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
              <QuestionCard
                q={q}
                timer={timeLimit > 0 && <TimerBar key={q.key} seconds={timeLimit} running={!answered} onTimeout={() => pick(TIMEOUT)} />}
                showKana={kanaUpFront || showReading}
                showRomaji={showReading}
                showHint={!answered && revealed.includes("hint")}
              />
            </motion.div>
          </motion.div>

          <ChoiceGrid choices={q.choices} correctId={q.correctChoiceId} picked={state.picked} onPick={pick} reveal={!real} />

          <AnimatePresence>
            {nextStep && (
              <motion.div
                key="hint-btn"
                className="self-center"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1, rotate: [0, -6, 6, -3, 0] }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ type: "spring", stiffness: 420, damping: 16, rotate: { delay: 1.2, duration: 0.6 } }}
              >
                <PuffyButton
                  variant="plain"
                  testId="btn-hint"
                  onClick={() => {
                    haptic("light");
                    setHintLevel((n) => n + 1);
                  }}
                >
                  {/* One button for the whole ladder (a swap would leave the old one clickable mid-exit); only the label pops. */}
                  <motion.span key={nextStep} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
                    {nextStep === "reading" ? "💡 Pista: lectura" : hintLevel > 0 ? "💡 Otra pista" : "💡 Pista"}
                  </motion.span>
                </PuffyButton>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {answered && !real && (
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
              <div className="flex items-center gap-3">
                <motion.span
                  aria-hidden
                  className="text-2xl font-extrabold whitespace-nowrap"
                  initial={{ scale: 0, rotate: -20 }}
                  animate={wrong ? { scale: 1, rotate: [0, -8, 8, 0] } : { scale: 1, rotate: 0, y: [0, -8, 0] }}
                  transition={{ type: "spring", stiffness: 400, damping: 12, y: { duration: 0.5, repeat: 2 }, rotate: { duration: 0.5 } }}
                >
                  {wrong ? "(｡•́︿•̀｡)" : "(ﾉ◕ヮ◕)ﾉ✧"}
                </motion.span>
              <p role="status" className="text-lg font-extrabold">{timedOut ? "¡Se acabó el tiempo! ⏰" : wrong ? (q.isRetry ? "Casi… ¡sigue practicando!" : "Casi… ¡la verás otra vez!") : "¡Correcto! ✨"}</p>
              </div>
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

/** Countdown at the top of the question card: shrinking bar + seconds left, alarm-red and pulsing (scale) in the last ~30%.
 *  Fires onTimeout at 0; freezes (keeps showing what was left) once `running` turns off. */
function TimerBar({ seconds, running, onTimeout }: { seconds: number; running: boolean; onTimeout(): void }) {
  // The latest callback, so the timer never fires a stale one after a re-render.
  const cb = useRef(onTimeout);
  useEffect(() => {
    cb.current = onTimeout;
  });
  const reduce = useReducedMotion();
  const [msLeft, setMsLeft] = useState(seconds * 1000);
  // ponytail: driven by state, not a mount animation: the exam's AnimatePresence initial={false} and
  // reduced motion both skip those, which left the bar empty from the start (no visible timer).
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, end - Date.now());
      setMsLeft(left);
      if (left === 0) {
        clearInterval(id);
        cb.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [seconds, running]);
  const secs = Math.ceil(msLeft / 1000);
  const late = msLeft <= seconds * 300;
  // Reduced motion: the bar steps once per second instead of gliding.
  const ratio = (reduce ? secs * 1000 : msLeft) / (seconds * 1000);
  const pulse = late && running && !reduce;
  return (
    <div data-testid="timer" role="timer" aria-label={`${secs} segundos`} className="flex w-full items-center gap-2">
      <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-chip shadow-[0_0_0_2px_var(--color-outline)]">
        <motion.div
          data-testid="timer-fill"
          className={`h-full origin-left rounded-full transition-colors ${late ? "bg-alarm" : "bg-accent-strong"}`}
          style={{ scaleX: ratio }}
        />
      </div>
      <motion.span
        data-testid="timer-secs"
        className={`w-11 text-right text-lg font-extrabold tabular-nums ${late ? "text-alarm" : "text-ink"}`}
        animate={pulse ? { scale: [1, 1.08] } : { scale: 1 }}
        transition={{ duration: 0.5, repeat: pulse ? Infinity : 0, repeatType: "reverse" }}
      >
        {secs}s
      </motion.span>
    </div>
  );
}
