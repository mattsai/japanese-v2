import { requeueWrong, type RoundResult } from "@/features/study-core/exam";
import type { ExamQuestion, Rng } from "@/features/study-core/types";

export type ExamState = {
  round: ExamQuestion[];
  index: number;
  picked: string | null;
  /** Keyed by question key without "#retry"; only the first answer counts. */
  firstAttempt: Record<string, boolean>;
  streak: number;
};

export type ExamAction = { type: "pick"; choiceId: string; rng?: Rng } | { type: "next" };

const baseKey = (key: string) => key.replace(/#retry$/, "");

export function initExamState(round: ExamQuestion[]): ExamState {
  return { round, index: 0, picked: null, firstAttempt: {}, streak: 0 };
}

export function examReducer(state: ExamState, action: ExamAction): ExamState {
  // A second "next" (double tap on the sliding-out sheet) must not skip an unanswered question.
  if (action.type === "next") return state.picked === null ? state : { ...state, index: state.index + 1, picked: null };

  const q = state.round[state.index];
  if (!q || state.picked !== null) return state;
  const correct = action.choiceId === q.correctChoiceId;
  const key = baseKey(q.key);
  const firstAttempt = key in state.firstAttempt ? state.firstAttempt : { ...state.firstAttempt, [key]: correct };
  return {
    ...state,
    picked: action.choiceId,
    firstAttempt,
    round: correct ? state.round : requeueWrong(state.round, state.index, action.rng),
    streak: correct ? state.streak + 1 : 0,
  };
}

export function isFinished(state: ExamState): boolean {
  return state.index >= state.round.length;
}

export function toResult(state: ExamState): RoundResult {
  const itemOf = new Map(state.round.map((q) => [baseKey(q.key), q.itemId]));
  const entries = Object.entries(state.firstAttempt);
  const wrongKeys = entries.filter(([, ok]) => !ok).map(([key]) => key);
  const wrongItemIds = [...new Set(wrongKeys.map((key) => itemOf.get(key) ?? key))];
  const correct = entries.filter(([, ok]) => ok).length;
  return { correct, wrong: entries.length - correct, wrongItemIds, wrongKeys };
}
