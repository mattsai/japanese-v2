"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ExamQuestion } from "@/features/study-core/types";
import { FitText } from "./FitText";
import { JaNoWrap } from "./JaNoWrap";
import { PuffyCard } from "./PuffyCard";

const POP = {
  initial: { opacity: 0, scale: 0.6, y: -6 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { type: "spring", stiffness: 480, damping: 18 },
} as const;

/** The exam prompt card. Shared with the e2e layout harness so both measure the same markup. */
export function QuestionCard({
  q,
  showKana,
  showRomaji,
  showHint,
  timer,
}: {
  q: ExamQuestion;
  showKana: boolean;
  showRomaji: boolean;
  showHint: boolean;
  /** Countdown shown at the top of the card (timed exams). */
  timer?: React.ReactNode;
}) {
  const kana = showKana ? q.promptReading : undefined;
  const romaji = showRomaji ? q.promptRomaji : undefined;
  return (
    <PuffyCard className="flex flex-col items-center gap-2 px-5 py-6 text-center">
      {timer}
      <div data-testid="exam-question" className="flex w-full flex-col items-center gap-2">
        {q.isRetry && <span className="rounded-full bg-pink px-3 py-0.5 text-sm font-extrabold text-pink-ink">🔁 Otra vez</span>}
        {q.badges.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {q.badges.map((b) => (
              <span key={b.label} className="rounded-full bg-chip px-2.5 py-1 text-xs font-bold text-ink">
                {b.label}: {b.value}
              </span>
            ))}
          </div>
        )}
        <div className="w-full font-extrabold">
          {q.promptStyle === "sentence" ? (
            <Sentence text={q.prompt} />
          ) : q.promptLang === "ja" ? (
            <FitText text={q.prompt} max={44} min={22} />
          ) : (
            <span className="text-2xl">{q.prompt}</span>
          )}
        </div>
        {q.promptNote && <p className="text-sm font-bold text-ink-soft">{q.promptNote}</p>}
        {/* Announce hint reveals to screen readers; `contents` keeps the flex gap layout. */}
        <div aria-live="polite" className="contents">
        <AnimatePresence initial={false}>
          {(kana || romaji) && (
            <motion.p key="reading" {...POP} data-testid="prompt-reading" className="text-sm font-bold text-ink-soft">
              {kana && <span className="whitespace-nowrap">{kana}</span>}
              {kana && romaji && " · "}
              {romaji && (
                <motion.span key={romaji} {...POP} className="inline-block whitespace-nowrap">
                  {romaji}
                </motion.span>
              )}
            </motion.p>
          )}
          {showHint && q.hint && (
            <motion.p key="hint" {...POP} data-testid="prompt-hint" className="rounded-2xl bg-chip px-3 py-1.5 text-sm text-ink-soft">
              💡 <JaNoWrap text={q.hint} />
            </motion.p>
          )}
        </AnimatePresence>
        </div>
      </div>
    </PuffyCard>
  );
}

/** JLPT-style sentence: breaks only at the spaces between phrases (keep-all), inside a phrase only if it can't fit. */
function Sentence({ text }: { text: string }) {
  return (
    <p lang="ja" className="text-xl leading-relaxed break-keep wrap-anywhere">
      {text.split(/(【[^】]+】|（　）)/).map((part, i) =>
        part.startsWith("【") ? (
          <span key={i} className="text-accent underline decoration-4 underline-offset-6">
            {part.slice(1, -1)}
          </span>
        ) : part === "（　）" ? (
          <span key={i} aria-label="hueco" className="mx-1 inline-block h-7 w-12 translate-y-1 rounded-lg border-2 border-dashed border-accent bg-chip" />
        ) : (
          part
        ),
      )}
    </p>
  );
}
