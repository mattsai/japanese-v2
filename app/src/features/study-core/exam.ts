import { shuffle } from "./shuffle";
import type { ExamFilter, ExamQuestion, Rng, RoundSize, SectionProgress, StudyItem } from "./types";

export type RoundResult = {
  correct: number;
  wrong: number;
  wrongItemIds: string[];
  /** Base question keys answered wrong on the first attempt (one verb item has many forms). */
  wrongKeys: string[];
  /** First-attempt score per question type (verb tense, 文法, …), for the weak-spot breakdown. */
  byKind?: { kind: string; correct: number; total: number }[];
};

export function filterItems(items: StudyItem[], progress: SectionProgress, filter: ExamFilter): StudyItem[] {
  if (filter === "all") return [...items];
  return items.filter((i) => progress[i.id]?.state === filter);
}

export function buildRound(questions: ExamQuestion[], size: RoundSize, rng?: Rng): ExamQuestion[] {
  const mixed = shuffle(questions, rng);
  return size === "all" ? mixed : mixed.slice(0, size);
}

export function requeueWrong(round: ExamQuestion[], index: number, rng: Rng = Math.random): ExamQuestion[] {
  const q = round[index];
  if (!q || q.isRetry) return round;
  const retryKey = `${q.key}#retry`;
  if (round.some((r) => r.key === retryKey)) return round;
  const offset = 3 + Math.floor(rng() * 3);
  const at = Math.min(index + offset, round.length);
  const retry: ExamQuestion = { ...q, key: retryKey, isRetry: true };
  return [...round.slice(0, at), retry, ...round.slice(at)];
}
