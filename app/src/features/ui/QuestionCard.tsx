import type { ExamQuestion } from "@/features/study-core/types";
import { FitText } from "./FitText";
import { JaNoWrap } from "./JaNoWrap";
import { PuffyCard } from "./PuffyCard";

/** The exam prompt card. Shared with the e2e layout harness so both measure the same markup. */
export function QuestionCard({ q, showReading, showHint }: { q: ExamQuestion; showReading: boolean; showHint: boolean }) {
  return (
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
        {showHint && <p className="text-sm text-ink-soft">💡 <JaNoWrap text={q.hint} /></p>}
      </div>
    </PuffyCard>
  );
}
