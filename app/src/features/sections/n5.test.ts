import { describe, expect, it } from "vitest";
import { n5Vocab } from "../n5/catalog";
import { BLANK, n5, readingSlips } from "./n5";
import { glosses } from "./vocab";

describe("n5 section", () => {
  it("makes JLPT-style reading slips", () => {
    expect(readingSlips("がっこう")).toEqual(expect.arrayContaining(["がこう", "がっこ", "かっこう"]));
    expect(readingSlips("せんせい")).not.toContain("せんせい");
  });

  const all = n5.questions(n5.items().map((i) => i.id));
  const byId = new Map(n5Vocab.map((w) => [w.id, w]));

  it("fill-in questions: one blank, and no distractor shares a meaning with the answer", () => {
    for (const q of all.filter((q) => q.key.endsWith(":fill"))) {
      expect(q.prompt.split(BLANK)).toHaveLength(2);
      expect(q.promptNote).toBeTruthy();
      const answer = byId.get(q.itemId)!;
      const gl = new Set(glosses(answer.meaningEs));
      for (const c of q.choices.filter((c) => c.id !== "correct")) {
        const o = byId.get(c.id)!;
        expect(o.japanese).not.toBe(answer.japanese);
        expect(glosses(o.meaningEs).some((g) => gl.has(g)), `${answer.japanese} vs ${o.japanese}`).toBe(false);
      }
    }
  });

  it("reading questions underline the word and never offer the right reading twice", () => {
    for (const q of all.filter((q) => q.key.endsWith(":read"))) {
      const w = byId.get(q.itemId)!;
      expect(q.prompt).toContain(`【${w.japanese}】`);
      expect(q.choices.find((c) => c.id === "correct")!.label).toBe(w.reading);
      expect(q.choices.filter((c) => c.label === w.reading)).toHaveLength(1);
    }
  });
});
