"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { sections } from "@/features/sections";
import { buildRound, filterItems, type RoundResult } from "@/features/study-core/exam";
import type { ExamFilter, ExamQuestion, Knowledge, RoundSize, SectionId } from "@/features/study-core/types";
import { SectionTabs } from "@/features/ui/SectionTabs";
import { SkyBackground } from "@/features/ui/SkyBackground";
import { useProgress } from "@/features/ui/useProgress";
import { ClassifyScreen } from "./ClassifyScreen";
import { ExamScreen } from "./ExamScreen";
import { ExamSetup } from "./ExamSetup";
import { MarksScreen } from "./MarksScreen";
import { ResultScreen } from "./ResultScreen";
import { SectionHome } from "./SectionHome";

const REDES_LINKS = [
  { label: "Instagram", handle: "_matt.sai_", href: "https://instagram.com/_matt.sai_" },
  { label: "GitHub", handle: "mattsai", href: "https://github.com/mattsai" },
  { label: "PayPal", handle: "@kenpaachii", href: "https://paypal.me/kenpaachii" },
];

function RedesDialog({ onClose }: { onClose(): void }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-ink/30 p-3 sm:place-items-center"
      onClick={onClose}
      role="presentation"
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label="Redes"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="puffy w-full max-w-md rounded-[28px] bg-cream p-5 text-ink"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold tracking-widest text-ink-soft uppercase">Redes</p>
            <h2 className="mt-1 text-2xl font-extrabold">Narumero</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar redes"
            className="grid size-9 place-items-center rounded-full bg-chip text-sm font-extrabold text-ink-soft"
          >
            ✕
          </button>
        </div>
        <p className="mt-3 text-sm font-bold text-ink-soft">
          Kawaii Nihongo owo es un espacio chiquito para estudiar japonés sin drama.
        </p>
        <div className="mt-4 grid gap-2">
          {REDES_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-extrabold shadow-[0_0_0_2px_var(--color-chip)]"
            >
              <span>{link.label}</span>
              <span className="truncate text-accent">{link.handle}</span>
            </a>
          ))}
        </div>
      </motion.section>
    </div>
  );
}

type Screen =
  | { name: "home" }
  | { name: "classify" }
  | { name: "exam-setup" }
  | { name: "exam"; round: ExamQuestion[] }
  | { name: "result"; result: RoundResult; round: ExamQuestion[] }
  | { name: "marks" };

export function AppShell() {
  // Single hook instance: a second one would overwrite this one's saves.
  const { progress, ready, mark, answer } = useProgress();
  const [section, setSection] = useState<SectionId>("verbs");
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [roundId, setRoundId] = useState(0);
  const [showRedes, setShowRedes] = useState(false);

  const def = sections[section];
  const items = useMemo(() => def.items(), [def]);
  const sectionProgress = progress.sections[section];

  const counts = useMemo(() => {
    const known = items.filter((i) => sectionProgress[i.id]?.state === "known").length;
    const unknown = items.filter((i) => sectionProgress[i.id]?.state === "unknown").length;
    return { all: items.length, known, unknown };
  }, [items, sectionProgress]);

  const go = useCallback((next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  const startRound = (round: ExamQuestion[]) => {
    setRoundId((n) => n + 1);
    go({ name: "exam", round });
  };

  const onStart = (filter: ExamFilter, size: RoundSize) => {
    const picked = filterItems(items, sectionProgress, filter);
    startRound(buildRound(def.questions(picked.map((i) => i.id)), size));
  };

  const onMark = useCallback((id: string, s: Knowledge) => mark(section, id, s), [mark, section]);
  const onAnswer = useCallback((id: string, correct: boolean) => answer(section, id, correct), [answer, section]);
  const home = () => go({ name: "home" });

  const changeSection = (id: SectionId) => {
    setSection(id);
    go({ name: "home" });
  };

  const labelOf = (id: string) => {
    const item = items.find((i) => i.id === id);
    return item ? `${item.japanese} — ${item.meaningEs}` : id;
  };

  const renderScreen = () => {
    switch (screen.name) {
      case "home":
        return (
          <SectionHome
            section={section}
            stats={{ total: counts.all, known: counts.known, unknown: counts.unknown }}
            onClassify={() => go({ name: "classify" })}
            onExam={() => go({ name: "exam-setup" })}
            onMarks={() => go({ name: "marks" })}
          />
        );
      case "classify":
        return (
          <ClassifyScreen
            key={section}
            section={section}
            items={items}
            progress={sectionProgress}
            onMark={onMark}
            onDone={() => go({ name: "exam-setup" })}
          />
        );
      case "exam-setup":
        return <ExamSetup section={section} counts={counts} onStart={onStart} />;
      case "exam":
        return (
          <ExamScreen
            key={roundId}
            round={screen.round}
            onAnswer={onAnswer}
            onFinish={(result) => go({ name: "result", result, round: screen.round })}
            onExit={home}
          />
        );
      case "result":
        return (
          <ResultScreen
            result={screen.result}
            total={screen.result.correct + screen.result.wrong}
            failedLabels={screen.result.wrongItemIds.map(labelOf)}
            onRetryWrong={() => startRound(buildRound(def.questions(screen.result.wrongItemIds), "all"))}
            onAgain={() => go({ name: "exam-setup" })}
            onHome={home}
          />
        );
      case "marks":
        return (
          <MarksScreen section={section} items={items} progress={sectionProgress} onMark={onMark} onBack={home} />
        );
    }
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-4 px-4"
      style={{
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        paddingLeft: "max(1rem, env(safe-area-inset-left))",
        paddingRight: "max(1rem, env(safe-area-inset-right))",
      }}
    >
      <SkyBackground />

      <header className="flex items-center justify-between gap-3">
        <button type="button" onClick={home} className="flex flex-col items-start text-left">
          <h1 className="text-xl font-extrabold whitespace-nowrap text-ink">Kawaii Nihongo owo</h1>
          <span className="text-xs font-bold text-ink-soft">Narumero</span>
        </button>
        <button
          type="button"
          onClick={() => setShowRedes(true)}
          className="rounded-full bg-white/85 px-4 py-2 text-xs font-extrabold text-ink-soft shadow-[0_0_0_2px_var(--color-outline)]"
        >
          Redes
        </button>
      </header>

      <SectionTabs active={section} onChange={changeSection} />

      <main className="relative flex-1">
        {!ready ? (
          <p className="py-16 text-center text-sm font-extrabold text-ink-soft">Cargando tus marcas… ☁️</p>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${section}-${screen.name}-${roundId}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {showRedes && <RedesDialog onClose={() => setShowRedes(false)} />}
    </div>
  );
}
