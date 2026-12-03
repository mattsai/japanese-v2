import { describe, expect, it } from "vitest";
import {
  LEGACY_VERB_KEY, PROGRESS_KEY, emptyProgress, loadProgress, markItem, recordAnswer, saveProgress,
  type KeyValueStore,
} from "./progress";

function memStore(initial: Record<string, string> = {}): KeyValueStore & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("markItem", () => {
  it("sets state, resets streak, leaves original untouched", () => {
    const p = recordAnswer(emptyProgress(), "verbs", "a", true);
    const snap = JSON.stringify(p);
    const q = markItem(p, "verbs", "a", "known");
    expect(q.sections.verbs.a.state).toBe("known");
    expect(q.sections.verbs.a.streak).toBe(0);
    expect(JSON.stringify(p)).toBe(snap);
  });
});

describe("recordAnswer", () => {
  it("wrong -> unknown, streak 0, counters up", () => {
    const p = recordAnswer(emptyProgress(), "verbs", "a", false);
    expect(p.sections.verbs.a).toEqual({ state: "unknown", streak: 0, seen: 1, wrong: 1 });
  });
  it("3 correct in a row from unknown -> known", () => {
    let p = markItem(emptyProgress(), "verbs", "a", "unknown");
    for (let i = 0; i < 3; i++) p = recordAnswer(p, "verbs", "a", true);
    expect(p.sections.verbs.a.state).toBe("known");
    expect(p.sections.verbs.a.streak).toBe(3);
  });
  it("2 correct then wrong -> streak 0", () => {
    let p = emptyProgress();
    p = recordAnswer(p, "kanji", "a", true);
    p = recordAnswer(p, "kanji", "a", true);
    p = recordAnswer(p, "kanji", "a", false);
    expect(p.sections.kanji.a.streak).toBe(0);
    expect(p.sections.kanji.a.state).toBe("unknown");
  });
});

describe("loadProgress / saveProgress", () => {
  it("missing -> empty", () => {
    expect(loadProgress(memStore())).toEqual(emptyProgress());
  });
  it("corrupt JSON -> empty and key removed", () => {
    const s = memStore({ [PROGRESS_KEY]: "{bad" });
    expect(loadProgress(s)).toEqual(emptyProgress());
    expect(s.map.has(PROGRESS_KEY)).toBe(false);
  });
  it("old shape -> empty", () => {
    const s = memStore({ [PROGRESS_KEY]: '{"version":1}' });
    expect(loadProgress(s)).toEqual(emptyProgress());
  });
  it("round-trips", () => {
    const s = memStore();
    const p = recordAnswer(emptyProgress(), "verbs", "a", false);
    saveProgress(s, p);
    expect(loadProgress(s)).toEqual(p);
  });
  it("migrates legacy verb knowledge", () => {
    const s = memStore({ [LEGACY_VERB_KEY]: '{"taberu":"known","nomu":"unknown"}' });
    const p = loadProgress(s);
    expect(p.sections.verbs.taberu).toEqual({ state: "known", streak: 0, seen: 0, wrong: 0 });
    expect(p.sections.verbs.nomu.state).toBe("unknown");
    expect(s.map.has(LEGACY_VERB_KEY)).toBe(false);
    expect(JSON.parse(s.map.get(PROGRESS_KEY)!).version).toBe(2);
  });

  it("getItem throwing -> empty", () => {
    const s = { ...memStore(), getItem: () => { throw new Error("denied"); } };
    expect(loadProgress(s)).toEqual(emptyProgress());
  });
  it("setItem throwing -> saveProgress false, no throw", () => {
    const s = { ...memStore(), setItem: () => { throw new Error("quota"); } };
    expect(saveProgress(s, emptyProgress())).toBe(false);
    expect(saveProgress(memStore(), emptyProgress())).toBe(true);
  });
  it("migration with failing setItem returns migrated and keeps legacy key", () => {
    const base = memStore({ [LEGACY_VERB_KEY]: '{"taberu":"known"}' });
    const s = { ...base, setItem: () => { throw new Error("quota"); } };
    expect(loadProgress(s).sections.verbs.taberu.state).toBe("known");
    expect(base.map.has(LEGACY_VERB_KEY)).toBe(true);
  });
  it.each(["null", '{"version":2}', '{"version":2,"sections":{"verbs":[]}}', "[]"])("invalid shape %s -> empty", (raw) => {
    expect(loadProgress(memStore({ [PROGRESS_KEY]: raw }))).toEqual(emptyProgress());
  });
  it("missing section defaults to empty and keeps the others", () => {
    const raw = JSON.stringify({ version: 2, sections: { verbs: { a: { state: "known", streak: 1, seen: 2, wrong: 0 } } } });
    const p = loadProgress(memStore({ [PROGRESS_KEY]: raw }));
    expect(p.sections.verbs.a).toEqual({ state: "known", streak: 1, seen: 2, wrong: 0 });
    expect(p.sections.adjectives).toEqual({});
    expect(p.sections.kanji).toEqual({});
  });
  it("normalizes bad entries", () => {
    const raw = JSON.stringify({ version: 2, sections: { verbs: { a: { state: "x", streak: "n", seen: null } }, adjectives: {}, kanji: {} } });
    const a = loadProgress(memStore({ [PROGRESS_KEY]: raw })).sections.verbs.a;
    expect(a).toEqual({ state: undefined, streak: 0, seen: 0, wrong: 0 });
  });
});
