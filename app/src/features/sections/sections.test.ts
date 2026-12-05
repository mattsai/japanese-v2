import { describe, expect, it } from "vitest";
import { sectionOrder, sections } from "./index";

/** Independent of vocab.ts: "Interesante; divertido" -> {"interesante", "divertido"} (accents folded). */
const glosses = (meaning: string) =>
  meaning
    .split(/[;,/]/)
    .map((m) => m.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase())
    .filter(Boolean);
const overlap = (a: string, b: string) => glosses(a).some((g) => glosses(b).includes(g));

describe.each(sectionOrder)("section %s", (id) => {
  const section = sections[id];
  const items = section.items();
  const byId = new Map(items.map((i) => [i.id, i]));

  it("has unique item ids and metadata", () => {
    expect(items.length).toBeGreaterThan(0);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(section.label).toBeTruthy();
    expect(section.emoji).toBeTruthy();
  });

  it("returns [] for no ids", () => {
    expect(section.questions([])).toEqual([]);
  });

  it("builds valid questions for every item, in both directions", () => {
    for (const rng of [() => 0.1, () => 0.9, Math.random]) {
      const qs = section.questions(items.map((i) => i.id), rng);
      expect(qs.length).toBeGreaterThanOrEqual(items.length);
      expect(new Set(qs.map((q) => q.key)).size).toBe(qs.length);
      for (const q of qs) {
        expect(q.section).toBe(id);
        expect(byId.has(q.itemId)).toBe(true);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.label)).size).toBe(4);
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
        expect(q.choices.filter((c) => c.id === q.correctChoiceId)).toHaveLength(1);
        expect(q.hint).toBeTruthy();
        expect(q.explanation).toBeTruthy();
        // verbs: choices are forms; n5: own checks in n5.test.ts (choice ids aren't item ids).
        if (id !== "verbs" && id !== "n5") {
          const answer = byId.get(q.itemId)!;
          const others = q.choices.filter((c) => c.id !== q.correctChoiceId).map((c) => byId.get(c.id)!);
          // No second valid answer: no choice may share any gloss item (e.g. "divertido") with another.
          const all = [answer, ...others];
          for (const [i, a] of all.entries()) {
            for (const b of all.slice(i + 1)) {
              expect(overlap(a.meaningEs, b.meaningEs), `${a.meaningEs} vs ${b.meaningEs}`).toBe(false);
              expect(a.japanese).not.toBe(b.japanese);
            }
          }
        }
      }
    }
  });

  it("only asks for requested items", () => {
    const first = items[0].id;
    expect(new Set(section.questions([first]).map((q) => q.itemId))).toEqual(new Set([first]));
  });
});

describe("vocab distractors", () => {
  it("never pair known overlapping glosses with their answer", () => {
    const pairs = [["面白い", "楽しい"], ["暇", "自由"], ["好き", "大好き"]];
    const items = [...sections.adjectives.items(), ...sections.kanji.items()];
    for (const [answer, clash] of pairs) {
      const item = items.find((i) => i.japanese === answer);
      const other = items.find((i) => i.japanese === clash);
      expect(item && other, `${answer} / ${clash} in catalog`).toBeTruthy();
      const section = sections[item!.section];
      for (let n = 0; n < 200; n++) {
        const q = section.questions([item!.id])[0];
        expect(q.choices.map((c) => c.id)).not.toContain(other!.id);
      }
    }
  });
});

describe("directions", () => {
  it("adjectives follow rng", () => {
    const id = sections.adjectives.items()[0].id;
    expect(sections.adjectives.questions([id], () => 0.1)[0].direction).toBe("ja-es");
    expect(sections.adjectives.questions([id], () => 0.9)[0].direction).toBe("es-ja");
  });
  it("verbs conjugate with Tiempo and Modo badges", () => {
    const q = sections.verbs.questions([sections.verbs.items()[0].id])[0];
    expect(q.direction).toBe("conjugate");
    expect(q.badges.map((b) => b.label)).toEqual(["Tiempo", "Modo"]);
    expect(q.choices.find((c) => c.id === "correct")).toBeTruthy();
  });
});

describe("verb distractors", () => {
  it("never offer a progressive (ている) form for existence verbs", () => {
    for (const id of ["verb-aru", "verb-iru"]) {
      for (const rng of [() => 0.1, () => 0.5, () => 0.9, Math.random]) {
        const qs = sections.verbs.questions([id], rng);
        expect(qs.length).toBeGreaterThan(0);
        for (const q of qs) {
          expect(q.choices.some((c) => /てい(る|ます)$/.test(c.label))).toBe(false);
        }
      }
    }
  });
});
