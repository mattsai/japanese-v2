import { describe, expect, it } from "vitest";
import { sectionOrder, sections } from "@/features/sections";
import { MAX_JA_ONE_COLUMN, MAX_JA_PROMPT } from "./fitLimits";

// e2e/questions.spec.ts proves strings of these lengths fit at 360px; this proves the catalog stays under them.
describe.each(sectionOrder)("fit limits: %s", (id) => {
  const def = sections[id];
  const ids = def.items().map((i) => i.id);
  const questions = [...def.questions(ids, () => 0.1), ...def.questions(ids, () => 0.9)];

  it(`every Japanese choice label is <= ${MAX_JA_ONE_COLUMN} chars`, () => {
    const tooLong = questions.flatMap((q) => q.choices).filter((c) => c.lang === "ja" && c.label.length > MAX_JA_ONE_COLUMN);
    expect(tooLong.map((c) => c.label)).toEqual([]);
  });

  it(`every Japanese prompt is <= ${MAX_JA_PROMPT} chars`, () => {
    const tooLong = questions.filter((q) => q.promptLang === "ja" && q.promptStyle !== "sentence" && q.prompt.length > MAX_JA_PROMPT);
    expect(tooLong.map((q) => q.prompt)).toEqual([]);
  });
});
