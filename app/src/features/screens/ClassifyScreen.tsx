"use client";

import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { buildClassifyDeck } from "@/features/study-core/deck";
import type { ItemProgress, Knowledge, SectionId, SectionProgress, StudyItem } from "@/features/study-core/types";
import { ProgressBar } from "@/features/ui/ProgressBar";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";
import { SwipeCard } from "@/features/ui/SwipeCard";
import { celebrate, haptic } from "@/features/ui/feedback";

const FRONT = { rotate: 0, scale: 1, y: 0, opacity: 1 };
const BACK = { rotate: -4, scale: 0.94, y: 14, opacity: 1 };

/**
 * One card position in the stack. An exiting front card (swipe) stays on top of the promoted one;
 * an exiting back card (only on undo) stays underneath and just fades (SwipeCard exit with dir 0).
 */
function StackSlot({ front, children }: { front: boolean; children: React.ReactNode }) {
  const isPresent = useIsPresent();
  const z = !front ? "pointer-events-none z-0" : isPresent ? "z-10" : "pointer-events-none z-20";
  const testId = !isPresent ? "swipe-card-exiting" : front ? "swipe-card" : "swipe-card-back";
  return (
    <motion.div
      data-testid={testId}
      className={`absolute inset-0 ${z}`}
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
 * Tinder-style classify deck. Render only once progress is ready (useProgress().ready): the deck is
 * built from progress at mount. The deck is built once per mount (and on "Barajar otra vez"), never on
 * progress changes, so the order doesn't jump. Parent should key this by `section` to rebuild on tab change.
 */
export function ClassifyScreen({
  section,
  items,
  progress,
  onMark,
  onRestore,
  onDone,
}: {
  section: SectionId;
  items: StudyItem[];
  progress: SectionProgress;
  onMark(id: string, s: Knowledge): void;
  /** Puts an item's progress back as it was before a decision (undo). */
  onRestore(id: string, prev: ItemProgress | undefined): void;
  onDone(): void;
}) {
  const [deck, setDeck] = useState(() => buildClassifyDeck(items, progress));
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  // Progress of each decided card (by deck position) as it was before the decision.
  const before = useRef<({ id: string; prev: ItemProgress | undefined } | undefined)[]>([]);

  const done = index >= deck.length;
  const known = items.filter((i) => progress[i.id]?.state === "known").length;
  const unknown = items.filter((i) => progress[i.id]?.state === "unknown").length;

  // Takes the expected index so a stale call (double tap, key repeat) can't decide the next card too.
  const decide = useCallback(
    (at: number, s: Knowledge) => {
      const item = deck[at];
      if (!item || at !== index) return;
      haptic("light");
      // Snapshot before marking so undo can put the item back exactly as it was.
      before.current[at] = { id: item.id, prev: progress[item.id] };
      onMark(item.id, s);
      setDir(s === "known" ? 1 : -1);
      setIndex(at + 1);
    },
    [deck, index, onMark, progress],
  );

  // Undo re-shows the previous card and restores its mark. dir 0 = the card pushed out of the
  // 2-card window fades instead of flying off.
  const undo = () => {
    if (index === 0) return;
    const snap = before.current[index - 1];
    if (snap) onRestore(snap.id, snap.prev);
    setDir(0);
    setIndex(index - 1);
  };

  const reshuffle = () => {
    before.current = [];
    setDeck(buildClassifyDeck(items, progress));
    setIndex(0);
  };

  // Once per completion (guards StrictMode double effects and re-renders while done).
  const celebrated = useRef(false);
  useEffect(() => {
    if (!done) celebrated.current = false;
    else if (deck.length > 0 && !celebrated.current) {
      celebrated.current = true;
      celebrate();
    }
  }, [done, deck.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input,textarea,select,[contenteditable],[role=dialog]")) return;
      if (document.querySelector("[role=dialog]")) return;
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
        <div className="-mx-4 overflow-x-clip px-4 pt-4">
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
            <PuffyButton variant="pink" testId="btn-unknown" onClick={() => decide(index, "unknown")}>
              ✗ No me lo sé
            </PuffyButton>
            <PuffyButton variant="primary" testId="btn-known" onClick={() => decide(index, "known")}>
              ✓ Me lo sé
            </PuffyButton>
          </>
        )}
        <PuffyButton variant="plain" testId="btn-undo" onClick={undo} disabled={index === 0} className="col-span-2">
          ↶ Deshacer
        </PuffyButton>
      </div>
    </section>
  );
}
