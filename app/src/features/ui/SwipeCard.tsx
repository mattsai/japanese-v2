"use client";

import { animate, motion, useIsPresent, useMotionValue, useTransform, type PanInfo } from "motion/react";
import type { Knowledge, StudyItem } from "@/features/study-core/types";
import { FitText } from "./FitText";

const DISTANCE = 110;
const VELOCITY = 500;
const FLY = 520;

/** Exit pose; `custom` from the parent AnimatePresence is the direction (1 right, -1 left, 0 = fade only, e.g. undo). */
const variants = {
  exit: (dir: number) =>
    dir === 0
      ? { opacity: 0, transition: { duration: 0.18 } }
      : { x: dir * FLY, opacity: 0, transition: { duration: 0.32, ease: "easeIn" as const } },
};

export function SwipeCard({
  item,
  onDecide,
  showMeaning = true,
}: {
  item: StudyItem;
  onDecide(s: Knowledge): void;
  showMeaning?: boolean;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, (v) => v / 20);
  const knownOpacity = useTransform(x, [20, DISTANCE], [0, 1]);
  const knownScale = useTransform(x, [20, DISTANCE], [1.6, 1]);
  const unknownOpacity = useTransform(x, [-DISTANCE, -20], [1, 0]);
  const unknownScale = useTransform(x, [-DISTANCE, -20], [1, 1.6]);
  const isPresent = useIsPresent();

  function onDragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.x > DISTANCE || velocity.x > VELOCITY) onDecide("known");
    else if (offset.x < -DISTANCE || velocity.x < -VELOCITY) onDecide("unknown");
    else animate(x, 0, { type: "spring", stiffness: 500, damping: 26 });
  }

  return (
    <motion.div
      drag={isPresent ? "x" : false}
      dragMomentum={false}
      onDragEnd={onDragEnd}
      style={{ x, rotate }}
      variants={variants}
      initial={{ x: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit="exit"
      whileDrag={{ scale: 1.03 }}
      className="puffy absolute inset-0 flex cursor-grab touch-pan-y flex-col items-center justify-center rounded-[28px] border-[5px] border-white bg-cream text-ink select-none active:cursor-grabbing"
    >
      <motion.div
        aria-hidden
        style={{ opacity: knownOpacity, scale: knownScale }}
        className="absolute top-5 right-4 rotate-[-12deg] rounded-xl bg-white px-2.5 py-1 text-sm font-extrabold whitespace-nowrap text-accent shadow-[0_0_0_2px_var(--color-outline)]"
      >
        ME LO SÉ!
      </motion.div>
      <motion.div
        aria-hidden
        style={{ opacity: unknownOpacity, scale: unknownScale }}
        className="absolute top-5 left-4 rotate-12 rounded-xl bg-white px-2.5 py-1 text-sm font-extrabold whitespace-nowrap text-pink-ink shadow-[0_0_0_2px_#e8b4c6]"
      >
        NO ME LO SÉ
      </motion.div>

      <div className="w-full px-6 text-center leading-none font-extrabold" lang="ja">
        <FitText text={item.japanese} max={72} min={36} />
      </div>
      {item.reading !== item.japanese && (
        <div className="mt-3 text-xl font-bold whitespace-nowrap text-ink-soft" lang="ja">
          {item.reading}
        </div>
      )}
      {showMeaning && (
        <div className="mt-3 max-w-[85%] truncate rounded-full bg-chip px-3 py-1 text-sm font-extrabold tracking-wider text-ink-soft uppercase">
          {item.meaningEs}
        </div>
      )}
    </motion.div>
  );
}
