import { describe, expect, it } from "vitest";
import { n5AdjectiveCatalog } from "../adjective-practice";
import { n5VerbCatalog } from "../verb-practice";
import { MAX_JA_PROMPT } from "../ui/fitLimits";
import { n5Grammar, n5Vocab } from "./catalog";

const KANA = /^[぀-ゟ゠-ヿー・]+$/;
const BLANK = "（　）";
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe("N5 catalog", () => {
  it("has unique ids across words and grammar", () => {
    const ids = [...n5Vocab.map((w) => w.id), ...n5Grammar.map((g) => g.id)];
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("words are well formed", () => {
    const bad: string[] = [];
    const seen = new Set<string>();
    const elsewhere = new Set([...n5VerbCatalog.map((v) => v.kanji), ...n5AdjectiveCatalog.map((a) => a.japanese)]);
    for (const w of n5Vocab) {
      const why: string[] = [];
      if (!w.id.startsWith("n5v-")) why.push("id prefix");
      if (!KANA.test(w.reading)) why.push("reading not kana");
      if (!w.romaji.trim() || !w.meaningEs.trim() || !w.sentenceEs.trim()) why.push("empty field");
      if (count(w.sentence, "【") !== 1 || !w.sentence.includes(`【${w.japanese}】`)) why.push("sentence must contain 【japanese】 once");
      // Same spelling, different reading is a different word (人 ひと / 人 じん).
      if (seen.has(`${w.japanese}|${w.reading}`)) why.push("duplicate word");
      if (elsewhere.has(w.japanese)) why.push("already in verbs/adjectives");
      seen.add(`${w.japanese}|${w.reading}`);
      if (why.length) bad.push(`${w.id}: ${why.join(", ")}`);
    }
    expect(bad).toEqual([]);
  });

  it("grammar questions have one blank and one right answer", () => {
    const bad: string[] = [];
    for (const g of n5Grammar) {
      if (!g.id.startsWith("n5g-") || !g.pattern || !g.meaningEs || !g.explanation) bad.push(`${g.id}: fields`);
      if (g.questions.length < 3) bad.push(`${g.id}: needs 3+ questions`);
      // The pattern is the item title on Clasificar / Mis marcas cards, which fit one line.
      if (g.pattern.length > MAX_JA_PROMPT) bad.push(`${g.id}: pattern longer than ${MAX_JA_PROMPT}`);
      g.questions.forEach((q, i) => {
        const opts = [q.answer, ...q.distractors];
        if (count(q.sentence, BLANK) !== 1) bad.push(`${g.id}#${i}: blank`);
        if (new Set(opts).size !== 4 || opts.some((o) => !o.trim())) bad.push(`${g.id}#${i}: options`);
        if (!q.sentenceEs.trim()) bad.push(`${g.id}#${i}: sentenceEs`);
      });
    }
    expect(bad).toEqual([]);
  });
});
