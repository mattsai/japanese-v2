import { describe, expect, it } from "vitest";
import { buildClassifyDeck } from "./deck";
import type { StudyItem } from "./types";

const items: StudyItem[] = Array.from({ length: 20 }, (_, i) => ({
  id: `i${i}`, section: "verbs", japanese: "x", reading: "x", meaningEs: "x",
}));

describe("buildClassifyDeck", () => {
  const progress = Object.fromEntries(
    items.slice(0, 8).map((it) => [it.id, { state: "known" as const, streak: 0, seen: 0, wrong: 0 }]),
  );
  it("puts unmarked before marked and keeps every item once", () => {
    const deck = buildClassifyDeck(items, progress);
    expect(deck.map((d) => d.id).sort()).toEqual(items.map((d) => d.id).sort());
    const firstMarked = deck.findIndex((d) => progress[d.id]);
    expect(firstMarked).toBe(12);
    expect(deck.slice(0, 12).every((d) => !progress[d.id])).toBe(true);
  });
});
