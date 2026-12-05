"use client";

import { useCallback, useEffect, useState } from "react";
import { emptyProgress, loadProgress, markItem, recordAnswer, restoreItem, saveProgress } from "@/features/study-core/progress";
import type { ItemProgress, Knowledge, ProgressState, SectionId } from "@/features/study-core/types";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // ponytail: localStorage blocked (privacy mode) -> progress lives in memory only.
    return null;
  }
}

/**
 * Progress state backed by localStorage. Loads after mount (no hydration mismatch), saves on change once loaded.
 * Call it once at the app root and pass `progress` down; several instances would overwrite each other's saves.
 */
export function useProgress(): {
  progress: ProgressState;
  ready: boolean;
  mark(section: SectionId, id: string, s: Knowledge): void;
  answer(section: SectionId, id: string, correct: boolean): void;
  restore(section: SectionId, id: string, prev: ItemProgress | undefined): void;
} {
  const [progress, setProgress] = useState(emptyProgress);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const store = storage();
    // localStorage may only be read after mount (no hydration mismatch), so both setStates must live here.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (store) setProgress(loadProgress(store));
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    // Never save before loading, or the empty initial state would overwrite stored data.
    if (!ready) return;
    const store = storage();
    if (store) saveProgress(store, progress);
  }, [ready, progress]);

  const mark = useCallback((section: SectionId, id: string, s: Knowledge) => {
    setProgress((p) => markItem(p, section, id, s));
  }, []);

  const answer = useCallback((section: SectionId, id: string, correct: boolean) => {
    setProgress((p) => recordAnswer(p, section, id, correct));
  }, []);

  const restore = useCallback((section: SectionId, id: string, prev: ItemProgress | undefined) => {
    setProgress((p) => restoreItem(p, section, id, prev));
  }, []);

  return { progress, ready, mark, answer, restore };
}
