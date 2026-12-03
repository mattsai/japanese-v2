import { n5KanjiMemorandum } from "../kanji-memorandum/kanji";
import type { ExamQuestion, Rng, StudyItem } from "../study-core/types";
import { vocabQuestion } from "./vocab";
import type { SectionDef } from "./index";

const items = (): StudyItem[] =>
  n5KanjiMemorandum.map((k) => ({
    id: k.id,
    section: "kanji",
    japanese: k.character,
    reading: k.kunyomi[0] ?? k.onyomi[0] ?? "",
    meaningEs: k.meaningEs,
  }));

export const kanji: SectionDef = {
  id: "kanji",
  label: "Kanji",
  emoji: "🈁",
  items,
  questions(itemIds: string[], rng: Rng = Math.random): ExamQuestion[] {
    const all = items();
    const src = new Map(n5KanjiMemorandum.map((k) => [k.id, k]));
    const wanted = new Set(itemIds);
    return all
      .filter((i) => wanted.has(i.id))
      .map((i) => {
        const k = src.get(i.id)!;
        return vocabQuestion(
          i,
          all,
          {
            badges: k.strokes ? [{ label: "Trazos", value: String(k.strokes) }] : [],
            hint: `${k.hint} On: ${k.onyomi.join("、") || "-"} / Kun: ${k.kunyomi.join("、") || "-"}`,
          },
          rng,
        );
      });
  },
};
