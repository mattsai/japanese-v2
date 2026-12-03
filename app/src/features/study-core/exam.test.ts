import { describe, expect, it } from "vitest";
import { buildRound, filterItems, requeueWrong } from "./exam";
import type { ExamQuestion, StudyItem } from "./types";

const q = (i: number): ExamQuestion => ({
  key: `q${i}`, itemId: `i${i}`, section: "verbs", direction: "ja-es", prompt: "p", promptLang: "ja",
  badges: [], choices: [], correctChoiceId: "a", hint: "", explanation: "",
});
const pool = Array.from({ length: 50 }, (_, i) => q(i));

describe("filterItems", () => {
  const items: StudyItem[] = ["a", "b", "c"].map((id) => ({ id, section: "verbs", japanese: id, reading: id, meaningEs: id }));
  const progress = {
    a: { state: "known" as const, streak: 0, seen: 0, wrong: 0 },
    b: { state: "unknown" as const, streak: 0, seen: 0, wrong: 0 },
  };
  it("filters", () => {
    expect(filterItems(items, progress, "all")).toHaveLength(3);
    expect(filterItems(items, progress, "known").map((i) => i.id)).toEqual(["a"]);
    expect(filterItems(items, progress, "unknown").map((i) => i.id)).toEqual(["b"]);
  });
});

describe("buildRound", () => {
  it("size 20 of 50 -> 20 unique", () => {
    const r = buildRound(pool, 20);
    expect(new Set(r.map((x) => x.key)).size).toBe(20);
  });
  it("all -> all", () => expect(buildRound(pool, "all")).toHaveLength(50));
  it("larger than pool -> pool length", () => expect(buildRound(pool.slice(0, 5), 10)).toHaveLength(5));
});

describe("requeueWrong", () => {
  const round = pool.slice(0, 20);
  it("inserts retry copy 3-5 later", () => {
    const out = requeueWrong(round, 2, () => 0);
    expect(out).toHaveLength(21);
    expect(out[5]).toEqual({ ...round[2], key: "q2#retry", isRetry: true });
    const out2 = requeueWrong(round, 2, () => 0.99);
    expect(out2[7].key).toBe("q2#retry");
    expect(round).toHaveLength(20);
  });
  it("clamps to end", () => {
    const out = requeueWrong(round.slice(0, 3), 2, () => 0);
    expect(out[3].key).toBe("q2#retry");
  });
  it("double requeue on same index yields one retry", () => {
    const once = requeueWrong(round, 2, () => 0);
    const twice = requeueWrong(once, 2, () => 0);
    expect(twice).toBe(once);
    expect(twice.filter((r) => r.key === "q2#retry")).toHaveLength(1);
  });
  it("retry returns round unchanged", () => {
    const out = requeueWrong(round, 2, () => 0);
    expect(requeueWrong(out, 5, () => 0)).toBe(out);
  });
});
