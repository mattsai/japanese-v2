"use client";

import { useState } from "react";
import { sections } from "@/features/sections";
import type { ExamFilter, ExamMode, RoundSize, SectionId, TimeLimit } from "@/features/study-core/types";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

const FILTERS: { id: ExamFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "known", label: "Me los sé" },
  { id: "unknown", label: "No me los sé" },
];

const LONG_ROUND = 100;

const PRESET_SIZES: RoundSize[] = [10, 20];

const MODES: { id: ExamMode; label: string; note: string }[] = [
  { id: "practice", label: "📖 Práctica", note: "Pistas, corrección al momento y repites las falladas." },
  { id: "real", label: "🎯 Real", note: "Sin pistas ni corrección hasta el final. Apruebas con 60%." },
];

const TIMES: { id: TimeLimit; label: string; sub: string }[] = [
  { id: 0, label: "🌸 Fácil", sub: "sin reloj" },
  { id: 10, label: "⏱️ Medio", sub: "10 s" },
  { id: 5, label: "🔥 Difícil", sub: "5 s" },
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
  onStart(filter: ExamFilter, size: RoundSize, mode: ExamMode, time: TimeLimit): void;
  onClassify(): void;
}) {
  const [filter, setFilter] = useState<ExamFilter>("all");
  const [size, setSize] = useState<RoundSize>(20);
  const [custom, setCustom] = useState("30");
  const [mode, setMode] = useState<ExamMode>("practice");
  const [time, setTime] = useState<TimeLimit>(0);
  // ponytail: N5 asks whole sentences, too long to read in 5-10 s, so it's always untimed.
  const timed = section !== "n5";
  const isCustom = typeof size === "number" && !PRESET_SIZES.includes(size);
  const pickCustom = (raw: string) => {
    setCustom(raw);
    const n = Math.floor(Number(raw));
    if (n >= 1) setSize(n);
  };
  const { label, emoji } = sections[section];
  // ponytail: if the chosen filter later drops to 0 (e.g. progress reset), fall back to "all" at render time.
  const activeFilter = counts[filter] > 0 ? filter : "all";
  // "Todas" on verbs can be 2,000+ questions: ask once before starting a round that long.
  const total = size === "all" ? questionCounts[activeFilter] : size;
  const needsConfirm = total > LONG_ROUND;
  // Tied to the current choice, so changing filter or size asks again.
  const choiceKey = `${activeFilter}-${size}-${mode}`;
  const [confirmedFor, setConfirmedFor] = useState<string | null>(null);
  const confirming = confirmedFor === choiceKey;
  const start = () => {
    if (needsConfirm && !confirming) setConfirmedFor(choiceKey);
    else onStart(activeFilter, size, mode, timed ? time : 0);
  };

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
          {PRESET_SIZES.map((n) => (
            <Chip key={n} testId={`size-${n}`} selected={size === n} onClick={() => setSize(n)}>
              {n}
            </Chip>
          ))}
          <Chip testId="size-custom" selected={isCustom} onClick={() => pickCustom(custom)}>
            Otra
          </Chip>
          <Chip testId="size-all" selected={size === "all"} onClick={() => setSize("all")}>
            Todas ({questionCounts[activeFilter]})
          </Chip>
        </div>
        {isCustom && (
          <label className="flex items-center justify-center gap-2 text-sm font-extrabold text-ink-soft">
            Número de preguntas:
            <input
              data-testid="size-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={questionCounts[activeFilter]}
              value={custom}
              onChange={(e) => pickCustom(e.target.value)}
              className="w-20 rounded-xl bg-chip px-3 py-2 text-center text-ink"
            />
          </label>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-extrabold text-ink-soft">¿Cómo?</h3>
        <div className="flex gap-2">
          {MODES.map((m) => (
            <Chip key={m.id} testId={`mode-${m.id}`} selected={mode === m.id} onClick={() => setMode(m.id)}>
              {m.label}
            </Chip>
          ))}
        </div>
        <p className="text-center text-xs font-bold text-ink-soft">{MODES.find((m) => m.id === mode)!.note}</p>
      </section>

      {timed && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-extrabold text-ink-soft">Dificultad</h3>
          <div className="flex gap-2">
            {TIMES.map((t) => (
              <Chip key={t.id} testId={`time-${t.id}`} selected={time === t.id} onClick={() => setTime(t.id)}>
                <span className="whitespace-nowrap">{t.label}</span>
                <span className="text-xs opacity-80">{t.sub}</span>
              </Chip>
            ))}
          </div>
        </section>
      )}

      <PuffyButton
        variant="primary"
        testId="btn-start"
        className="min-h-14 w-full text-base"
        disabled={counts[activeFilter] === 0}
        onClick={start}
      >
        {needsConfirm && confirming ? `¿Seguro? Son ${total} preguntas · Empezar` : "Empezar ✨"}
      </PuffyButton>
    </PuffyCard>
  );
}
