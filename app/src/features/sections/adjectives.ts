import { n5AdjectiveCatalog } from "../adjective-practice";
import type { ExamQuestion, Rng, StudyItem } from "../study-core/types";
import { vocabQuestion } from "./vocab";
import type { SectionDef } from "./index";

const kindOf = new Map<string, string>(n5AdjectiveCatalog.map((a) => [a.id, a.kind]));

const items = (): StudyItem[] =>
  n5AdjectiveCatalog.map((a) => ({
    id: a.id,
    section: "adjectives",
    japanese: a.japanese,
    reading: a.reading,
    romaji: a.romaji,
    meaningEs: a.meaningEs,
    tag: a.kind,
  }));

export const adjectives: SectionDef = {
  id: "adjectives",
  label: "Adjetivos",
  emoji: "🌸",
  items,
  questions(itemIds: string[], rng: Rng = Math.random): ExamQuestion[] {
    const all = items();
    const wanted = new Set(itemIds);
    return all
      .filter((i) => wanted.has(i.id))
      .map((i) =>
        vocabQuestion(
          i,
          all,
          {
            badges: [{ label: "Tipo", value: kindOf.get(i.id) === "na" ? "na-adjetivo" : "i-adjetivo" }],
            hint: `lectura: ${i.reading} (${i.romaji})`,
          },
          rng,
        ),
      );
  },
};
