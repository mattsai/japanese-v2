import { shuffle } from "../study-core/shuffle";
import type { ExamChoice, ExamQuestion, Rng, StudyItem } from "../study-core/types";

/** "Interesante; divertido" -> ["interesante", "divertido"]: split on ; , / then trim, lowercase, fold accents. */
export function glosses(meaningEs: string): string[] {
  return meaningEs
    .split(/[;,/]/)
    .map((m) => m.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase())
    .filter(Boolean);
}

/** Shared builder for one-item-per-question sections (adjectives, kanji). */
export function vocabQuestion(
  item: StudyItem,
  pool: StudyItem[],
  extra: { badges: ExamQuestion["badges"]; hint: string },
  rng: Rng,
): ExamQuestion {
  const jaEs = rng() < 0.5;
  // A distractor sharing any gloss with the answer or another distractor (e.g. "divertido") would be
  // a second correct choice, so every chosen item claims all its glosses and its Japanese.
  const taken = new Set([item.japanese, ...glosses(item.meaningEs)]);
  const distractors: StudyItem[] = [];
  for (const o of shuffle(pool, rng)) {
    if (distractors.length === 3) break;
    const own = [o.japanese, ...glosses(o.meaningEs)];
    if (own.some((g) => taken.has(g))) continue;
    own.forEach((g) => taken.add(g));
    distractors.push(o);
  }
  const toChoice = (o: StudyItem): ExamChoice =>
    jaEs
      ? { id: o.id, label: o.meaningEs, lang: "es" }
      : { id: o.id, label: o.japanese, sublabel: o.reading, lang: "ja" };

  return {
    key: item.id,
    itemId: item.id,
    section: item.section,
    direction: jaEs ? "ja-es" : "es-ja",
    prompt: jaEs ? item.japanese : item.meaningEs,
    promptReading: jaEs ? item.reading : undefined,
    promptRomaji: jaEs ? item.romaji : undefined,
    promptLang: jaEs ? "ja" : "es",
    badges: extra.badges,
    choices: shuffle([item, ...distractors].map(toChoice), rng),
    correctChoiceId: item.id,
    hint: extra.hint,
    explanation: `${item.japanese} (${item.reading}) significa ${item.meaningEs}.`,
  };
}
