"use client";

import { useState } from "react";
import { sections } from "@/features/sections";
import type { ExamFilter, RoundSize, SectionId } from "@/features/study-core/types";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

const FILTERS: { id: ExamFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "known", label: "Me los sé" },
  { id: "unknown", label: "No me los sé" },
];

const SIZES: { id: RoundSize; label: string }[] = [
  { id: 10, label: "10" },
  { id: 20, label: "20" },
  { id: "all", label: "Todas" },
];

function Chip({
  selected,
  disabled = false,
  onClick,
  testId,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick(): void;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`puffy-sm flex min-h-12 flex-1 flex-col items-center justify-center rounded-2xl px-2 py-2 text-sm font-extrabold transition-colors disabled:opacity-50 ${selected ? "bg-accent text-white" : "bg-chip text-ink-soft"}`}
    >
      {children}
    </button>
  );
}

export function ExamSetup({
  section,
  counts,
  questionCounts,
  onStart,
  onClassify,
}: {
  section: SectionId;
  counts: { all: number; known: number; unknown: number };
  /** Total questions per filter (verbs ask several forms per item), shown on "Todas". */
  questionCounts: { all: number; known: number; unknown: number };
  onStart(filter: ExamFilter, size: RoundSize): void;
  onClassify(): void;
}) {
  const [filter, setFilter] = useState<ExamFilter>("all");
  const [size, setSize] = useState<RoundSize>(20);
  const { label, emoji } = sections[section];
  // ponytail: if the chosen filter later drops to 0 (e.g. progress reset), fall back to "all" at render time.
  const activeFilter = counts[filter] > 0 ? filter : "all";

  return (
    <PuffyCard className="flex flex-col gap-5 p-5">
      <h2 className="text-center text-xl font-extrabold">
        <span aria-hidden>{emoji}</span> Examen de {label}
      </h2>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-extrabold text-ink-soft">¿Qué palabras?</h3>
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <Chip
              key={f.id}
              testId={`filter-${f.id}`}
              selected={activeFilter === f.id}
              disabled={counts[f.id] === 0}
              onClick={() => setFilter(f.id)}
            >
              <span className="whitespace-nowrap">{f.label}</span>
              <span className="text-xs opacity-80">{counts[f.id]}</span>
            </Chip>
          ))}
        </div>
      </section>

      {(counts.known === 0 || counts.unknown === 0) && (
        <div data-testid="filter-empty" className="flex flex-col items-center gap-2 rounded-2xl bg-chip p-3 text-center">
          <p className="text-xs font-bold text-ink-soft">
            {counts.known === 0 && counts.unknown === 0
              ? "Para repasar solo lo que sabes (o no), primero clasifica tus palabras."
              : `Aún no tienes palabras en “${counts.known === 0 ? "Me los sé" : "No me los sé"}”: clasifica más.`}
          </p>
          <PuffyButton variant="plain" testId="btn-go-classify" className="min-h-11" onClick={onClassify}>
            🃏 Ir a Clasificar
          </PuffyButton>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-extrabold text-ink-soft">¿Cuántas preguntas?</h3>
        <div className="flex gap-2">
          {SIZES.map((s) => (
            <Chip key={s.id} testId={`size-${s.id}`} selected={size === s.id} onClick={() => setSize(s.id)}>
              {s.id === "all" ? `${s.label} (${questionCounts[activeFilter]})` : s.label}
            </Chip>
          ))}
        </div>
      </section>

      <PuffyButton
        variant="primary"
        testId="btn-start"
        className="min-h-14 w-full text-base"
        disabled={counts[activeFilter] === 0}
        onClick={() => onStart(activeFilter, size)}
      >
        Empezar ✨
      </PuffyButton>
    </PuffyCard>
  );
}
