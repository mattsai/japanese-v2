"use client";

import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { buildClassifyDeck } from "@/features/study-core/deck";
import type { Knowledge, SectionId, SectionProgress, StudyItem } from "@/features/study-core/types";
import { ProgressBar } from "@/features/ui/ProgressBar";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";
import { SwipeCard } from "@/features/ui/SwipeCard";
import { celebrate, haptic } from "@/features/ui/feedback";

const FRONT = { rotate: 0, scale: 1, y: 0, opacity: 1 };
const BACK = { rotate: -4, scale: 0.94, y: 14, opacity: 1 };

/** One card position in the stack; an exiting (flying) card stays on top of the promoted one. */
function StackSlot({ front, children }: { front: boolean; children: React.ReactNode }) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      className={`absolute inset-0 ${!isPresent ? "z-20" : front ? "z-10" : "pointer-events-none z-0"}`}
      aria-hidden={!front || !isPresent}
      initial={{ ...BACK, opacity: 0 }}
      animate={front ? FRONT : BACK}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Tinder-style classify deck. The deck is built once per mount (and on "Barajar otra vez"), never on
 * progress changes, so the order doesn't jump. Parent should key this by `section` to rebuild on tab change.
 */
export function ClassifyScreen({
  section,
  items,
  progress,
  onMark,
  onDone,
}: {
  section: SectionId;
  items: StudyItem[];
  progress: SectionProgress;
  onMark(id: string, s: Knowledge): void;
  onDone(): void;
}) {
  const [deck, setDeck] = useState(() => buildClassifyDeck(items, progress));
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);

  const done = index >= deck.length;
  const known = items.filter((i) => progress[i.id]?.state === "known").length;
  const unknown = items.filter((i) => progress[i.id]?.state === "unknown").length;

  // Takes the expected index so a stale call (double tap, key repeat) can't decide the next card too.
  const decide = useCallback(
    (at: number, s: Knowledge) => {
      const item = deck[at];
      if (!item || at !== index) return;
      haptic("light");
      onMark(item.id, s);
      setDir(s === "known" ? 1 : -1);
      setIndex(at + 1);
    },
    [deck, index, onMark],
  );

  // ponytail: undo only re-shows the card; re-deciding overwrites the mark.
  const undo = () => setIndex((i) => Math.max(0, i - 1));

  const reshuffle = () => {
    setDeck(buildClassifyDeck(items, progress));
    setIndex(0);
  };

  useEffect(() => {
    if (done && deck.length > 0) celebrate();
  }, [done, deck.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "ArrowRight") decide(index, "known");
      else if (e.key === "ArrowLeft") decide(index, "unknown");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, index]);

  const visible = deck.slice(index, index + 2);

  return (
    <section aria-label={`Clasificar ${section}`} className="flex flex-col gap-1">
      <ProgressBar value={index} max={deck.length} />
      <div className="mx-1.5 flex justify-between text-xs font-extrabold text-ink-soft">
        <span>
          Clasificar · {Math.min(index + 1, deck.length)}/{deck.length}
        </span>
        <span>
          ✓ {known} · ✗ {unknown}
        </span>
      </div>

      {done ? (
        <PuffyCard tone="mint" className="mt-4 flex flex-col items-center gap-4 border-[5px] border-white p-6 text-center">
          <div data-testid="classify-done" className="text-2xl font-extrabold">
            ¡Clasificaste todo!
          </div>
          <div className="text-sm font-bold text-ink-soft">
            ✓ {known} me los sé · ✗ {unknown} por aprender
          </div>
          <div className="flex w-full flex-col gap-3">
            <PuffyButton variant="plain" onClick={reshuffle}>
              Barajar otra vez
            </PuffyButton>
            <PuffyButton variant="primary" onClick={onDone}>
              Ir al examen
            </PuffyButton>
          </div>
        </PuffyCard>
      ) : (
        // -mx/px + overflow-x-clip: the flying card must not create horizontal page scroll.
        <div className="-mx-6 overflow-x-clip px-6 pt-4">
          <div className="relative h-72">
            <AnimatePresence custom={dir}>
              {visible
                .map((item, i) => (
                  <StackSlot key={item.id} front={i === 0}>
                    <SwipeCard item={item} onDecide={(s) => decide(index + i, s)} showMeaning />
                  </StackSlot>
                ))
                .reverse()}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        {!done && (
          <>
            <PuffyButton variant="pink" onClick={() => decide(index, "unknown")}>
              <span data-testid="btn-unknown">✗ No me lo sé</span>
            </PuffyButton>
            <PuffyButton variant="primary" onClick={() => decide(index, "known")}>
              <span data-testid="btn-known">✓ Me lo sé</span>
            </PuffyButton>
          </>
        )}
        <PuffyButton variant="plain" onClick={undo} disabled={index === 0} className="col-span-2">
          <span data-testid="btn-undo">↶ Deshacer</span>
        </PuffyButton>
      </div>
    </section>
  );
}
