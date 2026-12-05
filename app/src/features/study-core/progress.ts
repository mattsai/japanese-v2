import type { ItemProgress, Knowledge, ProgressState, SectionId } from "./types";

export const PROGRESS_KEY = "kawaii-nihongo:progress:v2";
export const LEGACY_VERB_KEY = "japanese:n5-study-space:verb-knowledge";
/** Keys from the old app that nothing reads anymore; removed on load. */
export const OBSOLETE_KEYS = ["japanese:n5-study-space:verb-exam-order", "japanese:n5-prototype:schedules"];
export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const STREAK_TO_KNOW = 3;
const SECTIONS: SectionId[] = ["verbs", "adjectives", "kanji", "n5"];
const FRESH: ItemProgress = { streak: 0, seen: 0, wrong: 0 };

export function emptyProgress(): ProgressState {
  return { version: 2, sections: { verbs: {}, adjectives: {}, kanji: {}, n5: {} } };
}

function withItem(p: ProgressState, section: SectionId, id: string, item: ItemProgress): ProgressState {
  return { ...p, sections: { ...p.sections, [section]: { ...p.sections[section], [id]: item } } };
}

export function markItem(p: ProgressState, section: SectionId, itemId: string, state: Knowledge): ProgressState {
  const prev = p.sections[section][itemId] ?? FRESH;
  return withItem(p, section, itemId, { ...prev, state, manual: true, streak: 0 });
}

/** Puts an item back exactly as it was (undo); `prev` undefined removes it. */
export function restoreItem(p: ProgressState, section: SectionId, itemId: string, prev: ItemProgress | undefined): ProgressState {
  if (prev) return withItem(p, section, itemId, prev);
  const rest = { ...p.sections[section] };
  delete rest[itemId];
  return { ...p, sections: { ...p.sections, [section]: rest } };
}

export function recordAnswer(p: ProgressState, section: SectionId, itemId: string, correct: boolean): ProgressState {
  const prev = p.sections[section][itemId] ?? FRESH;
  if (!correct) {
    const state = prev.manual ? prev.state : "unknown";
    return withItem(p, section, itemId, { ...prev, state, streak: 0, seen: prev.seen + 1, wrong: prev.wrong + 1 });
  }
  const streak = prev.streak + 1;
  const state = !prev.manual && streak >= STREAK_TO_KNOW ? "known" : prev.state;
  return withItem(p, section, itemId, { ...prev, state, streak, seen: prev.seen + 1 });
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);

/** Returns a normalized state, or null when the shape is wrong. */
function normalize(v: unknown): ProgressState | null {
  if (!isObj(v) || v.version !== 2 || !isObj(v.sections)) return null;
  const out = emptyProgress();
  for (const s of SECTIONS) {
    // A missing section (e.g. added in a later version) starts empty; a wrong type is still corrupt.
    const sec = v.sections[s] ?? {};
    if (!isObj(sec)) return null;
    for (const [id, raw] of Object.entries(sec)) {
      if (!isObj(raw)) continue;
      const state = raw.state === "known" || raw.state === "unknown" ? raw.state : undefined;
      const item: ItemProgress = { state, streak: num(raw.streak), seen: num(raw.seen), wrong: num(raw.wrong) };
      if (raw.manual === true && state) item.manual = true;
      out.sections[s][id] = item;
    }
  }
  return out;
}

function migrateLegacy(raw: string): ProgressState {
  const p = emptyProgress();
  try {
    const old = JSON.parse(raw) as Record<string, unknown>;
    for (const [id, v] of Object.entries(old)) {
      if (v === "known" || v === "unknown") p.sections.verbs[id] = { state: v, manual: true, ...FRESH };
    }
  } catch {
    // ponytail: unreadable legacy data is dropped
  }
  return p;
}

export function loadProgress(store: KeyValueStore): ProgressState {
  try {
    for (const k of OBSOLETE_KEYS) store.removeItem(k);
    const raw = store.getItem(PROGRESS_KEY);
    if (raw !== null) {
      try {
        const normalized = normalize(JSON.parse(raw));
        if (normalized) return normalized;
      } catch {
        // fall through to reset
      }
      // Keep the unreadable value for manual recovery; a failed backup (quota) must not block the reset.
      // Never overwrite an older backup: the first corruption is the one most likely to hold real progress.
      try {
        const backupKey = `${PROGRESS_KEY}:corrupt`;
        store.setItem(store.getItem(backupKey) === null ? backupKey : `${backupKey}:${Date.now()}`, raw);
      } catch {
        // ponytail: best-effort backup
      }
      store.removeItem(PROGRESS_KEY);
      return emptyProgress();
    }
    const legacy = store.getItem(LEGACY_VERB_KEY);
    if (legacy === null) return emptyProgress();
    const migrated = migrateLegacy(legacy);
    // keep the legacy key if the save failed so the next load can retry
    if (saveProgress(store, migrated)) store.removeItem(LEGACY_VERB_KEY);
    return migrated;
  } catch {
    return emptyProgress();
  }
}

/** Returns true when saved; never throws (quota / private mode). */
export function saveProgress(store: KeyValueStore, p: ProgressState): boolean {
  try {
    store.setItem(PROGRESS_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
