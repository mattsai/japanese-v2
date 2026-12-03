import { describe, expect, it } from "vitest";
import type { ExamQuestion } from "@/features/study-core/types";
import { examReducer, initExamState, isFinished, toResult } from "./examReducer";

function q(id: string): ExamQuestion {
  return {
    key: `q-${id}`,
    itemId: id,
    section: "verbs",
    direction: "ja-es",
    prompt: id,
    promptLang: "ja",
    badges: [],
    choices: [
      { id: "ok", label: "ok", lang: "es" },
      { id: "bad", label: "bad", lang: "es" },
    ],
    correctChoiceId: "ok",
    hint: "",
    explanation: "",
  };
}

const rng = () => 0; // retry lands 3 positions later
const round = ["a", "b", "c", "d", "e"].map(q);

describe("examReducer", () => {
  it("records a double pick only once", () => {
    let s = initExamState(round);
    s = examReducer(s, { type: "pick", choiceId: "bad", rng });
    const after = examReducer(s, { type: "pick", choiceId: "ok", rng });
    expect(after).toBe(s);
    expect(s.picked).toBe("bad");
    expect(s.firstAttempt).toEqual({ "q-a": false });
    expect(s.round).toHaveLength(6);
  });

  it("ignores next before the question is answered (double tap on Siguiente)", () => {
    let s = initExamState(round);
    s = examReducer(s, { type: "pick", choiceId: "ok", rng });
    s = examReducer(s, { type: "next" });
    const again = examReducer(s, { type: "next" });
    expect(again).toBe(s);
    expect(s.index).toBe(1);
  });

  it("requeues a wrong pick 3-5 later and resets the streak", () => {
    let s = initExamState(round);
    s = examReducer(s, { type: "pick", choiceId: "ok", rng });
    expect(s.streak).toBe(1);
    s = examReducer(s, { type: "next" });
    s = examReducer(s, { type: "pick", choiceId: "bad", rng });
    expect(s.streak).toBe(0);
    expect(s.round[4]).toMatchObject({ key: "q-b#retry", isRetry: true });
    expect(round).toHaveLength(5); // input not mutated
  });

  it("counts first attempts only and finishes after the retry", () => {
    let s = initExamState(round.slice(0, 2));
    s = examReducer(s, { type: "pick", choiceId: "bad", rng }); // a wrong -> retry appended
    s = examReducer(s, { type: "next" });
    s = examReducer(s, { type: "pick", choiceId: "ok", rng }); // b right
    s = examReducer(s, { type: "next" });
    expect(isFinished(s)).toBe(false);
    expect(s.round[s.index].key).toBe("q-a#retry");
    s = examReducer(s, { type: "pick", choiceId: "ok", rng }); // retry right: ignored for result
    s = examReducer(s, { type: "next" });
    expect(isFinished(s)).toBe(true);
    expect(toResult(s)).toEqual({ correct: 1, wrong: 1, wrongItemIds: ["a"] });
  });

  it("does not requeue a retry again", () => {
    let s = initExamState(round.slice(0, 1));
    s = examReducer(s, { type: "pick", choiceId: "bad", rng });
    s = examReducer(s, { type: "next" });
    s = examReducer(s, { type: "pick", choiceId: "bad", rng });
    expect(s.round).toHaveLength(2);
    expect(toResult(s)).toEqual({ correct: 0, wrong: 1, wrongItemIds: ["a"] });
  });
});
