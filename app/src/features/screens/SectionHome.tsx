"use client";

import { motion } from "motion/react";
import { sections } from "@/features/sections";
import type { SectionId } from "@/features/study-core/types";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

function Stat({ value, label, tone }: { value: number; label: string; tone: string }) {
  return (
    <div className={`flex flex-1 flex-col items-center rounded-2xl px-2 py-3 ${tone}`}>
      {/* key re-mounts on change so the number pops (transform/opacity only). */}
      <motion.span
        key={value}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 18 }}
        className="text-2xl font-extrabold"
      >
        {value}
      </motion.span>
      <span className="text-xs font-bold whitespace-nowrap">{label}</span>
    </div>
  );
}

export function SectionHome({
  section,
  stats,
  onClassify,
  onExam,
  onMarks,
}: {
  section: SectionId;
  stats: { total: number; known: number; unknown: number };
  onClassify(): void;
  onExam(): void;
  onMarks(): void;
}) {
  const { label, emoji } = sections[section];
  const unclassified = Math.max(0, stats.total - stats.known - stats.unknown);
  const nothingYet = stats.known + stats.unknown === 0;

  return (
    <PuffyCard className="flex flex-col items-center gap-5 p-6 text-center">
      <div className="flex flex-col items-center gap-1">
        <span aria-hidden className="text-5xl">
          {emoji}
        </span>
        <h2 className="text-2xl font-extrabold">{label}</h2>
        <span className="text-xs font-bold text-ink-soft">{stats.total} palabras</span>
      </div>

      <div className="flex w-full gap-2">
        <Stat value={stats.known} label="Me las sé" tone="bg-mint text-ink" />
        <Stat value={stats.unknown} label="No me las sé" tone="bg-pink text-pink-ink" />
        <Stat value={unclassified} label="Sin clasificar" tone="bg-chip text-ink-soft" />
      </div>

      {nothingYet && (
        <p className="text-sm font-bold text-ink-soft">
          Empieza por Clasificar: desliza cada tarjeta a la derecha si te la sabes, a la izquierda si no.
        </p>
      )}

      <div className="flex w-full flex-col gap-3">
        <PuffyButton variant="primary" testId="btn-classify" className="min-h-14 w-full text-base" onClick={onClassify}>
          🃏 Clasificar
        </PuffyButton>
        <PuffyButton variant="pink" testId="btn-exam" className="min-h-14 w-full text-base" onClick={onExam}>
          📝 Examen
        </PuffyButton>
        <PuffyButton variant="plain" testId="btn-marks" className="min-h-14 w-full text-base" onClick={onMarks}>
          📋 Mis marcas
        </PuffyButton>
      </div>
    </PuffyCard>
  );
}
