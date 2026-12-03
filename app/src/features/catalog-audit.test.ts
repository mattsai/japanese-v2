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
      const gotTe = getVerbForm(verb, "te-form");
      const gotTa = getVerbForm(verb, "past", "informal");
      if (gotTe !== stem + te) bad.push(`${verb.id} te: ${gotTe} != ${stem + te}`);
      if (gotTa !== stem + ta) bad.push(`${verb.id} ta: ${gotTa} != ${stem + ta}`);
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

  it("every verb x all 16 targets x politeness matches independently derived forms", () => {
    const bad: string[] = [];
    for (const verb of verbs) {
      const e = expectedForms(verb.kanji, verb.group, verb.id);
      for (const target of targets) {
        for (const p of politeTargets.has(target) ? politenesses : [undefined]) {
          const got = getVerbForm(verb, target, p);
          const want = e(target, p ?? "formal");
          if (got !== want) bad.push(`${verb.id} ${target} ${p ?? ""}: got ${got}, want ${want}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("verb group matches -iru/-eru rules and known godan exceptions", () => {
    // ichidan-looking verbs (kana ends in いる/える) that are really godan
    const godanLooking = new Set(["帰る", "切る", "要る", "入る", "走る", "知る"]);
    const bad: string[] = [];
    for (const verb of verbs) {
      if (verb.group === "irregular") continue;
      if (!/[いえ]る$/.test(verb.kana)) continue;
      const want = godanLooking.has(verb.kanji) ? "godan" : "ichidan";
      if (verb.group !== want) bad.push(`${verb.id} ${verb.kanji}: ${verb.group}, want ${want}`);
    }
    expect(bad).toEqual([]);
  });

  it("no two verbs share the same first Spanish meaning", () => {
    const firsts = verbs.map((v) => v.meaningEs.split(";")[0].trim().toLowerCase());
    expect(dupes(firsts).filter((m) => !allowedDuplicateVerbMeanings.includes(m))).toEqual([]);
  });
});

const allowedDuplicateVerbMeanings: string[] = [];

const aRow: Record<string, string> = { う: "わ", く: "か", ぐ: "が", す: "さ", つ: "た", ぬ: "な", ぶ: "ば", む: "ま", る: "ら" };
const iRow: Record<string, string> = { う: "い", く: "き", ぐ: "ぎ", す: "し", つ: "ち", ぬ: "に", ぶ: "び", む: "み", る: "り" };

/** Independent derivation from kanji + group (not from the catalog's code). */
function expectedForms(kanji: string, group: string, id: string) {
  let masu: string; // masu stem
  let nai: string; // negative stem, without ない
  let te: string;
  let ta: string;
  const plain = kanji;
  if (kanji.endsWith("する")) {
    const n = kanji.slice(0, -2);
    [masu, nai, te, ta] = [`${n}し`, `${n}し`, `${n}して`, `${n}した`];
  } else if (kanji.endsWith("来る")) {
    const n = kanji.slice(0, -2);
    [masu, nai, te, ta] = [`${n}来`, `${n}来`, `${n}来て`, `${n}来た`];
  } else if (group === "ichidan") {
    const s = kanji.slice(0, -1);
    [masu, nai, te, ta] = [s, s, `${s}て`, `${s}た`];
  } else {
    const s = kanji.slice(0, -1);
    const end = kanji.slice(-1);
    const [t, a] = kanji.endsWith("行く") ? ["って", "った"] : teEnding[end];
    [masu, nai, te, ta] = [s + iRow[end], s + aRow[end], s + t, s + a];
  }
  const naiForm = id === "verb-aru" ? "ない" : `${nai}ない`;
  const naiPast = id === "verb-aru" ? "なかった" : `${nai}なかった`;
  const naiBase = id === "verb-aru" ? "な" : `${nai}な`;
  return (target: VerbFormTarget, p: VerbPoliteness): string => {
    const formal = p === "formal";
    switch (target) {
      case "present-future": return formal ? `${masu}ます` : plain;
      case "past": return formal ? `${masu}ました` : ta;
      case "negative": return formal ? `${masu}ません` : naiForm;
      case "past-negative": return formal ? `${masu}ませんでした` : naiPast;
      case "te-form": return te;
      case "te-kara": return `${te}から`;
      case "progressive":
        // ある has no progressive; catalog keeps its plain forms (excluded from exercises via "existence" tag)
        if (id === "verb-aru") return formal ? "あります" : "ある";
        return formal ? `${te}います` : `${te}いる`;
      case "te-kudasai": return `${te}ください`;
      case "te-mo-ii": return `${te}もいいです`;
      case "te-wa-ikemasen": return `${te}はいけません`;
      case "naide-kudasai": return `${naiBase}いでください`;
      case "nakute-mo-ii": return `${naiBase}くてもいいです`;
      case "tai": return `${masu}たいです`;
      case "mashou": return `${masu}ましょう`;
      case "masen-ka": return `${masu}ませんか`;
      case "nagara": return `${masu}ながら`;
    }
  };
}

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
