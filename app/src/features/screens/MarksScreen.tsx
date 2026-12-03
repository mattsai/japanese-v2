"use client";

import { useMemo, useState } from "react";
import { sections } from "@/features/sections";
import type { Knowledge, SectionId, SectionProgress, StudyItem } from "@/features/study-core/types";
import { FitText } from "@/features/ui/FitText";
import { PuffyButton } from "@/features/ui/PuffyButton";
import { PuffyCard } from "@/features/ui/PuffyCard";

type MarkFilter = "all" | Knowledge;

const FILTERS: { id: MarkFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "known", label: "Sé" },
  { id: "unknown", label: "No sé" },
];

/** Lowercase, Latin accents stripped ("é" -> "e"); same transform on both sides keeps kana matching. */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function MarksScreen({
  section,
  items,
  progress,
  onMark,
  onBack,
}: {
  section: SectionId;
  items: StudyItem[];
  progress: SectionProgress;
  onMark(id: string, s: Knowledge): void;
  onBack(): void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MarkFilter>("all");
  const { label, emoji } = sections[section];

  const visible = useMemo(() => {
    const q = fold(query.trim());
    return items.filter((i) => {
      if (filter !== "all" && progress[i.id]?.state !== filter) return false;
      return !q || [i.japanese, i.reading, i.meaningEs].some((f) => fold(f).includes(q));
    });
  }, [items, progress, query, filter]);

  return (
    <PuffyCard className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold">Mis marcas</h2>
          <p className="text-xs font-bold text-ink-soft">
            <span aria-hidden>{emoji}</span> {label}
          </p>
        </div>
        <PuffyButton variant="plain" className="min-h-10 shrink-0 px-4 text-xs whitespace-nowrap" onClick={onBack}>
          ← Volver
        </PuffyButton>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar en japonés o español"
        aria-label="Buscar palabra"
        className="w-full rounded-full bg-white px-4 py-3 text-sm font-bold text-ink shadow-[0_0_0_2px_var(--color-outline)] outline-none placeholder:text-ink-soft/70 focus:shadow-[0_0_0_3px_var(--color-accent)]"
      />

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`flex-1 rounded-full px-3 py-2 text-xs font-extrabold transition-colors ${
              filter === f.id ? "bg-accent text-white" : "bg-chip text-ink-soft"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm font-bold text-ink-soft">No hay palabras aquí todavía.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((item) => {
            const state = progress[item.id]?.state;
            return (
              <li
                key={item.id}
                data-testid="mark-row"
                className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 shadow-[0_0_0_2px_var(--color-chip)]"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="min-w-0" lang="ja" data-ja>
                    <FitText text={item.japanese} max={20} min={12} className="font-extrabold" />
                  </div>
                  <span className="truncate text-xs font-bold text-ink-soft">
                    {item.reading !== item.japanese ? `${item.reading} · ` : ""}
                    {item.meaningEs}
                  </span>
                </div>
                <div role="group" aria-label={`Marca de ${item.japanese}`} className="flex shrink-0 rounded-full bg-chip p-1">
                  <button
                    type="button"
                    aria-pressed={state === "unknown"}
                    onClick={() => onMark(item.id, "unknown")}
                    className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
                      state === "unknown" ? "bg-pink-ink text-white" : "text-ink-soft"
                    }`}
                  >
                    No sé
                  </button>
                  <button
                    type="button"
                    aria-pressed={state === "known"}
                    onClick={() => onMark(item.id, "known")}
                    className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
                      state === "known" ? "bg-accent text-white" : "text-ink-soft"
                    }`}
                  >
                    Sé
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PuffyCard>
  );
}
