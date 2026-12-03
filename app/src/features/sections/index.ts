import type { ExamQuestion, Rng, SectionId, StudyItem } from "../study-core/types";
import { adjectives } from "./adjectives";
import { kanji } from "./kanji";
import { verbs } from "./verbs";

export type SectionDef = {
  id: SectionId;
  label: string;
  emoji: string;
  items(): StudyItem[];
  questions(itemIds: string[], rng?: Rng): ExamQuestion[];
};

export const sections: Record<SectionId, SectionDef> = { verbs, adjectives, kanji };
export const sectionOrder: SectionId[] = ["verbs", "adjectives", "kanji"];
