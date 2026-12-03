import { describe, expect, it } from "vitest";
import { shuffle } from "./shuffle";

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("shuffle", () => {
  const ids = Array.from({ length: 50 }, (_, i) => `id${i}`);
  it("keeps the same multiset and does not mutate input", () => {
    const copy = [...ids];
    const out = shuffle(ids);
    expect(ids).toEqual(copy);
    expect([...out].sort()).toEqual([...ids].sort());
  });
  it("is deterministic with a seeded rng", () => {
    expect(shuffle(ids, seeded(7))).toEqual(shuffle(ids, seeded(7)));
  });
  it("differs between two Math.random shuffles", () => {
    expect(shuffle(ids)).not.toEqual(shuffle(ids));
  });
});
