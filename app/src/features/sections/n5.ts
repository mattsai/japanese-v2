import { n5Grammar, n5Vocab } from "../n5/catalog";
import type { N5GrammarPoint, N5Word } from "../n5/types";
import { shuffle } from "../study-core/shuffle";
import type { ExamChoice, ExamQuestion, Rng, StudyItem } from "../study-core/types";
import type { SectionDef } from "./index";
import { glosses } from "./vocab";

export const BLANK = "（　）";
const HAS_KANJI = /\p{Script=Han}/u;
const KIND = { read: "文字 · lectura", fill: "語彙 · vocabulario", grammar: "文法 · gramática" };

const items = (): StudyItem[] => [
  ...n5Vocab.map((w) => ({
    id: w.id,
    section: "n5" as const,
    japanese: w.japanese,
    reading: w.reading,
    romaji: w.romaji,
    meaningEs: w.meaningEs,
    tag: w.category,
  })),
  ...n5Grammar.map((g) => ({
    id: g.id,
    section: "n5" as const,
    japanese: g.pattern,
    reading: g.reading,
    meaningEs: g.meaningEs,
    tag: "grammar",
  })),
];

// Voiced/unvoiced pairs: か↔が … ほ↔ぼ (ぱ-row omitted, too rare at N5).
const DAKUTEN = "かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ";
const toggleDakuten = (ch: string) => {
  const i = DAKUTEN.indexOf(ch);
  return i < 0 ? ch : DAKUTEN[i % 2 ? i - 1 : i + 1];
};
const O_ROW = "おこごそぞとどのほぼもよろょ";
const GEMINABLE = "かきくけこさしすせそたちつてとぱぴぷぺぽ";

/** JLPT-style near misses of a reading: small っ, long vowel and dakuten slips (がっこう → がこう, ごうこう…). */
export function readingSlips(r: string): string[] {
  const out = new Set<string>();
  if (r.includes("っ")) out.add(r.replace("っ", ""));
  else {
    const i = [...r].findIndex((c, k) => k > 0 && GEMINABLE.includes(c));
    if (i > 0) out.add(r.slice(0, i) + "っ" + r.slice(i));
  }
  const long = r.match(new RegExp(`[${O_ROW}]う`));
  if (long) out.add(r.replace(long[0], long[0][0]));
  else {
    const i = [...r].findIndex((c) => O_ROW.includes(c));
    if (i >= 0) out.add(r.slice(0, i + 1) + "う" + r.slice(i + 1));
  }
  const d = toggleDakuten(r[0]);
  if (d !== r[0]) out.add(d + r.slice(1));
  out.delete(r);
  return [...out];
}

const choice = (id: string, label: string, sublabel?: string): ExamChoice => ({ id, label, sublabel, lang: "ja" });

function readQuestion(w: N5Word, rng: Rng): ExamQuestion {
  const fair = n5Vocab.filter((o) => o.reading !== w.reading && o.japanese !== w.japanese);
  // Same category first (more plausible); small categories top up from the whole list.
  const others = [...shuffle(fair.filter((o) => o.category === w.category), rng), ...shuffle(fair, rng)];
  const labels = new Set([w.reading]);
  for (const r of [...shuffle(readingSlips(w.reading), rng).slice(0, 2), ...others.map((o) => o.reading)]) {
    if (labels.size === 4) break;
    labels.add(r);
  }
  const wrong = [...labels].slice(1);
  return {
    key: `${w.id}:read`,
    itemId: w.id,
    section: "n5",
    direction: "ja-es",
    prompt: w.sentence,
    promptStyle: "sentence",
    promptLang: "ja",
    kind: KIND.read,
    badges: [{ label: "文字", value: "¿Cómo se lee la palabra subrayada?" }],
    choices: shuffle([choice("correct", w.reading), ...wrong.map((r, i) => choice(`d${i}`, r))], rng),
    correctChoiceId: "correct",
    hint: `Significa: ${w.meaningEs}`,
    explanation: `${w.japanese} se lee ${w.reading} (${w.romaji}): ${w.meaningEs}.`,
  };
}

function fillQuestion(w: N5Word, rng: Rng): ExamQuestion {
  // The translation is shown, so a distractor is only a problem if it shares a meaning with the answer.
  const taken = new Set([w.japanese, ...glosses(w.meaningEs)]);
  const picks: N5Word[] = [];
  const sameFirst = [...shuffle(n5Vocab.filter((o) => o.category === w.category), rng), ...shuffle(n5Vocab, rng)];
  for (const o of sameFirst) {
    if (picks.length === 3) break;
    const own = [o.japanese, ...glosses(o.meaningEs)];
    if (own.some((g) => taken.has(g))) continue;
    own.forEach((g) => taken.add(g));
    picks.push(o);
  }
  return {
    key: `${w.id}:fill`,
    itemId: w.id,
    section: "n5",
    direction: "ja-es",
    prompt: w.sentence.replace(`【${w.japanese}】`, BLANK),
    promptStyle: "sentence",
    promptNote: w.sentenceEs,
    promptLang: "ja",
    kind: KIND.fill,
    badges: [{ label: "語彙", value: "Completa la frase" }],
    choices: shuffle([w, ...picks].map((o) => choice(o === w ? "correct" : o.id, o.japanese, o.reading)), rng),
    correctChoiceId: "correct",
    hint: `Empieza por ${w.reading[0]}…`,
    explanation: `${w.japanese} (${w.reading}) = ${w.meaningEs}.`,
  };
}

function grammarQuestions(g: N5GrammarPoint, rng: Rng): ExamQuestion[] {
  return g.questions.map((q, i) => ({
    key: `${g.id}:${i}`,
    itemId: g.id,
    section: "n5",
    direction: "ja-es",
    prompt: q.sentence,
    promptStyle: "sentence",
    promptLang: "ja",
    kind: KIND.grammar,
    badges: [{ label: "文法", value: "Completa la frase" }],
    choices: shuffle([choice("correct", q.answer), ...q.distractors.map((d, k) => choice(`d${k}`, d))], rng),
    correctChoiceId: "correct",
    hint: `“${q.sentenceEs}”`,
    explanation: `${q.sentence.replace(BLANK, q.answer)} — ${q.sentenceEs} ${g.pattern}: ${g.explanation}`,
  }));
}

export const n5: SectionDef = {
  id: "n5",
  label: "N5",
  emoji: "🎌",
  items,
  questions(itemIds: string[], rng: Rng = Math.random): ExamQuestion[] {
    const wanted = new Set(itemIds);
    return [
      ...n5Vocab
        .filter((w) => wanted.has(w.id))
        .flatMap((w) => [...(HAS_KANJI.test(w.japanese) ? [readQuestion(w, rng)] : []), fillQuestion(w, rng)]),
      ...n5Grammar.filter((g) => wanted.has(g.id)).flatMap((g) => grammarQuestions(g, rng)),
    ];
  },
};
