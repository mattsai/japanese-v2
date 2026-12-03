import { describe, expect, it } from "vitest";
import { n5KanjiMemorandum } from "./kanji-memorandum/kanji";
import { n5AdjectiveCatalog } from "./adjective-practice/catalog";
import { getVerbCatalog, getVerbForm } from "./verb-practice/generator";
import type { VerbFormTarget, VerbPoliteness } from "@/types/verb-practice";

const targets: VerbFormTarget[] = [
  "present-future", "past", "negative", "past-negative", "te-form", "te-kara",
  "progressive", "te-kudasai", "te-mo-ii", "te-wa-ikemasen", "naide-kudasai",
  "nakute-mo-ii", "tai", "mashou", "masen-ka", "nagara",
];
const politeTargets = new Set<VerbFormTarget>(["present-future", "past", "negative", "past-negative", "progressive"]);
const politenesses: VerbPoliteness[] = ["formal", "informal"];
const verbs = getVerbCatalog();
const endsInKana = /[\u3041-\u3096\u30A1-\u30FA\u30FC]$/;

const teEnding: Record<string, [string, string]> = {
  う: ["って", "った"], つ: ["って", "った"], る: ["って", "った"],
  む: ["んで", "んだ"], ぶ: ["んで", "んだ"], ぬ: ["んで", "んだ"],
  く: ["いて", "いた"], ぐ: ["いで", "いだ"], す: ["して", "した"],
};

describe("verb forms audit", () => {
  it("every verb form is non-empty and ends in valid kana", () => {
    const bad: string[] = [];
    for (const verb of verbs) {
      for (const target of targets) {
        for (const p of politeTargets.has(target) ? politenesses : [undefined]) {
          const form = getVerbForm(verb, target, p);
          if (!form || !form.trim() || !endsInKana.test(form)) bad.push(`${verb.id} ${target} ${p}: "${form}"`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("godan te/ta forms follow ending rules", () => {
    const bad: string[] = [];
    for (const verb of verbs.filter((v) => v.group === "godan")) {
      const last = verb.kana.slice(-1);
      const stem = verb.kanji.slice(0, -1);
      const [te, ta] =
        verb.kanji.endsWith("行く") ? ["って", "った"] : teEnding[last] ?? ["?", "?"];
      const expTe = stem + te;
      const expTa = stem + ta;
      const gotTe = getVerbForm(verb, "te-form");
      const gotTa = getVerbForm(verb, "past", "informal");
      if (gotTe !== expTe) bad.push(`${verb.id} te: ${gotTe} != ${expTe}`);
      if (gotTa !== expTa) bad.push(`${verb.id} ta: ${gotTa} != ${expTa}`);
    }
    expect(bad).toEqual([]);
  });

  it("ichidan and irregular forms match known tables", () => {
    const table: Record<string, Record<string, string>> = {
      食べる: { te: "食べて", ta: "食べた", neg: "食べない", masu: "食べます", tai: "食べたいです" },
      来る: { te: "来て", ta: "来た", neg: "来ない", masu: "来ます", tai: "来たいです" },
      する: { te: "して", ta: "した", neg: "しない", masu: "します", tai: "したいです" },
      勉強する: { te: "勉強して", ta: "勉強した", neg: "勉強しない", masu: "勉強します", tai: "勉強したいです" },
    };
    for (const [kanji, exp] of Object.entries(table)) {
      const verb = verbs.find((v) => v.kanji === kanji);
      expect(verb, kanji).toBeDefined();
      if (!verb) continue;
      expect(getVerbForm(verb, "te-form"), kanji).toBe(exp.te);
      expect(getVerbForm(verb, "past", "informal"), kanji).toBe(exp.ta);
      expect(getVerbForm(verb, "negative", "informal"), kanji).toBe(exp.neg);
      expect(getVerbForm(verb, "present-future", "formal"), kanji).toBe(exp.masu);
      expect(getVerbForm(verb, "tai"), kanji).toBe(exp.tai);
    }
  });
});

// Pairs that legitimately share a Spanish gloss; empty unless truly unavoidable.
const allowedDuplicateMeanings: string[] = [];

function dupes(values: string[]) {
  const seen = new Set<string>();
  return [...new Set(values.filter((v) => (seen.has(v) ? true : (seen.add(v), false))))];
}

describe("adjective and kanji audit", () => {
  it("adjective meaningEs unique or flagged", () => {
    const d = dupes(n5AdjectiveCatalog.map((a) => a.meaningEs.trim().toLowerCase()))
      .filter((m) => !allowedDuplicateMeanings.includes(m));
    expect(d).toEqual([]);
  });

  it("kanji meaningEs unique", () => {
    expect(dupes(n5KanjiMemorandum.map((k) => k.meaningEs.trim().toLowerCase()))).toEqual([]);
  });

  it("kanji has at least one reading", () => {
    const bad = n5KanjiMemorandum.filter((k) => k.onyomi.length + k.kunyomi.length === 0).map((k) => k.character);
    expect(bad).toEqual([]);
  });
});
