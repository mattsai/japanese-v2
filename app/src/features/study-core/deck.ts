import { shuffle } from "./shuffle";
import type { Rng, SectionProgress, StudyItem } from "./types";

/** Unmarked items first, then marked; each group shuffled. */
export function buildClassifyDeck(items: StudyItem[], progress: SectionProgress, rng?: Rng): StudyItem[] {
  const unmarked = items.filter((i) => !progress[i.id]?.state);
  const marked = items.filter((i) => progress[i.id]?.state);
  return [...shuffle(unmarked, rng), ...shuffle(marked, rng)];
}
