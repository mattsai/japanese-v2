import { shuffle } from "../study-core/shuffle";
import type { ExamChoice, ExamQuestion, Rng, StudyItem } from "../study-core/types";

/** Shared builder for one-item-per-question sections (adjectives, kanji). */
export function vocabQuestion(
  item: StudyItem,
  pool: StudyItem[],
  extra: { badges: ExamQuestion["badges"]; hint: string },
  rng: Rng,
): ExamQuestion {
  const jaEs = rng() < 0.5;
  const eligible = pool.filter((o) => o.meaningEs !== item.meaningEs && o.japanese !== item.japanese);
  const seen = new Set<string>();
  const distractors = shuffle(eligible, rng)
    .filter((o) => !seen.has(o.meaningEs) && !seen.has(o.japanese) && !!seen.add(o.meaningEs) && !!seen.add(o.japanese))
    .slice(0, 3);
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
