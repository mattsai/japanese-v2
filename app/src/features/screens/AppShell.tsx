"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { sections } from "@/features/sections";
import { buildRound, filterItems, type RoundResult } from "@/features/study-core/exam";
import { shuffle } from "@/features/study-core/shuffle";
import type { ExamFilter, ExamMode, ExamQuestion, ItemProgress, Knowledge, RoundSize, SectionId, TimeLimit } from "@/features/study-core/types";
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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
            autoFocus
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
  | { name: "exam"; round: ExamQuestion[]; mode: ExamMode; time: TimeLimit }
  | { name: "result"; result: RoundResult; mode: ExamMode }
  | { name: "marks" };

const DEPTH: Record<Screen["name"], number> = { home: 0, classify: 1, "exam-setup": 1, marks: 1, exam: 2, result: 2 };
type HistoryState = { depth?: unknown; redes?: unknown } | null;
const historyDepth = (): number => {
  const d = (window.history.state as HistoryState)?.depth;
  return typeof d === "number" ? d : 0;
};
const redesOnTop = (): boolean => (window.history.state as HistoryState)?.redes === true;
let staleHistoryDropped = false;
// history.go(n) is async: until its popstate lands, historyDepth() is stale and the late pop must not
// be read as a user "back". Depth changes requested meanwhile are queued and applied when it lands.
let traversing = false;
let queuedDepth: number | null = null;

function syncHistory(to: number): void {
  if (traversing) {
    queuedDepth = to;
    return;
  }
  const from = historyDepth();
  if (to > from) for (let d = from + 1; d <= to; d++) window.history.pushState({ depth: d }, "");
  else if (to === from) window.history.replaceState({ ...window.history.state, depth: to, redes: false }, "");
  else {
    traversing = true;
    window.history.go(to - from);
  }
}

export function AppShell() {
  // Single hook instance: a second one would overwrite this one's saves.
  const { progress, ready, mark, answer, restore } = useProgress();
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

  // Questions per item (a verb has one per form); question keys are deterministic, so once per section.
  const questionsPerItem = useMemo(() => {
    const m = new Map<string, number>();
    for (const q of def.questions(items.map((i) => i.id))) m.set(q.itemId, (m.get(q.itemId) ?? 0) + 1);
    return m;
  }, [def, items]);
  const questionCounts = useMemo(() => {
    const sum = (state?: Knowledge) =>
      items
        .filter((i) => !state || sectionProgress[i.id]?.state === state)
        .reduce((n, i) => n + (questionsPerItem.get(i.id) ?? 0), 0);
    return { all: sum(), known: sum("known"), unknown: sum("unknown") };
  }, [items, sectionProgress, questionsPerItem]);

  // History mirrors screen depth (home 0, menus 1, exam/result 2) so the browser / Android back
  // button walks up instead of leaving the app. MainActivity's WebView goes back in history when it can.
  // The Redes dialog adds one entry at the same depth, so back closes it instead of leaving the screen.
  const go = useCallback((next: Screen) => {
    syncHistory(DEPTH[next.name]);
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  const openRedes = () => {
    if (traversing) return;
    window.history.pushState({ depth: historyDepth(), redes: true }, "");
    setShowRedes(true);
  };
  // Closing pops the dialog entry; onPop hides the dialog. `traversing` makes a double close a no-op
  // instead of a second back() that would pop the screen underneath.
  const closeRedes = useCallback(() => {
    if (traversing) return;
    if (redesOnTop()) {
      traversing = true;
      window.history.back();
    } else setShowRedes(false);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setShowRedes(false);
      if (traversing) {
        traversing = false;
        const to = queuedDepth;
        queuedDepth = null;
        if (to !== null) syncHistory(to);
        return;
      }
      const d = historyDepth();
      // Keep the screen if it's already at/above this depth (in-app jump up); else step to the parent.
      setScreen((s) => (DEPTH[s.name] <= d ? s : d === 0 ? { name: "home" } : { name: "exam-setup" }));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("popstate", onPop);
    // A reload on a deep screen starts at home: drop the stale entries so depth matches again.
    // (module flag: StrictMode runs effects twice and go() is async, so it would rewind twice).
    const stale = historyDepth() + (redesOnTop() ? 1 : 0);
    if (!staleHistoryDropped && stale > 0) {
      traversing = true;
      window.history.go(-stale);
    }
    staleHistoryDropped = true;
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const startRound = (round: ExamQuestion[], mode: ExamMode = "practice", time: TimeLimit = 0) => {
    setRoundId((n) => n + 1);
    go({ name: "exam", round, mode, time });
  };

  const onStart = (filter: ExamFilter, size: RoundSize, mode: ExamMode, time: TimeLimit) => {
    const picked = filterItems(items, sectionProgress, filter);
    // A sized round needs at most `size` items: build only their questions (a verb expands to ~21),
    // not the whole section's, which is slow on low-end phones.
    const ids = (size === "all" ? picked : shuffle(picked).slice(0, size)).map((i) => i.id);
    startRound(buildRound(def.questions(ids), size), mode, time);
  };

  const onMark = useCallback((id: string, s: Knowledge) => mark(section, id, s), [mark, section]);
  const onAnswer = useCallback((id: string, correct: boolean) => answer(section, id, correct), [answer, section]);
  const onRestore = useCallback(
    (id: string, prev: ItemProgress | undefined) => restore(section, id, prev),
    [restore, section],
  );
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
            onRestore={onRestore}
            onDone={() => go({ name: "exam-setup" })}
          />
        );
      case "exam-setup":
        return <ExamSetup section={section} counts={counts} questionCounts={questionCounts} onStart={onStart} onClassify={() => go({ name: "classify" })} />;
      case "exam":
        return (
          <ExamScreen
            key={roundId}
            round={screen.round}
            mode={screen.mode}
            timeLimit={screen.time}
            onAnswer={onAnswer}
            onFinish={(result) => go({ name: "result", result, mode: screen.mode })}
            onExit={home}
          />
        );
      case "result":
        return (
          <ResultScreen
            result={screen.result}
            mode={screen.mode}
            total={screen.result.correct + screen.result.wrong}
            failedLabels={screen.result.wrongItemIds.map(labelOf)}
            onRetryWrong={() => {
              // Only the failed forms: a verb item expands to ~21 questions, the round must not.
              const { wrongItemIds, wrongKeys } = screen.result;
              startRound(buildRound(def.questions(wrongItemIds).filter((q) => wrongKeys.includes(q.key)), "all"));
            }}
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
      className="mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-4 overflow-x-clip px-4"
      style={{
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        paddingLeft: "max(1rem, env(safe-area-inset-left))",
        paddingRight: "max(1rem, env(safe-area-inset-right))",
      }}
    >
      <SkyBackground />

      {/* Hidden mid-exam so the status row (counter, mode, exit) sits at the top. */}
      {screen.name !== "exam" && (
        <header className="flex items-center justify-between gap-3">
          <button type="button" onClick={home} className="flex flex-col items-start text-left">
            <h1 className="text-xl font-extrabold whitespace-nowrap text-ink">Kawaii Nihongo owo</h1>
            <span className="text-xs font-bold text-ink-soft">Narumero</span>
          </button>
          <button
            type="button"
            onClick={openRedes}
            className="rounded-full bg-white/85 px-4 py-2 text-xs font-extrabold text-ink-soft shadow-[0_0_0_2px_var(--color-outline)]"
          >
            Redes
          </button>
        </header>
      )}

      {/* Hidden mid-exam: switching section would silently drop the round (✕ Salir is the way out). */}
      {screen.name !== "exam" && <SectionTabs active={section} onChange={changeSection} />}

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

      {showRedes && <RedesDialog onClose={closeRedes} />}
    </div>
  );
}
