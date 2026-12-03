# Kawaii Nihongo Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the study UI and study logic of the N5 app so Verbos, Adjetivos and Kanji share one random Clasificar → Examen → Resultados flow, styled "Puffy Azul Natural" with motion.

**Architecture:** Pure logic in `src/features/study-core` (shuffle, progress, deck, exam), section adapters in `src/features/sections` that turn existing catalogs into `StudyItem`/`ExamQuestion`, React screens in `src/features/screens` built from primitives in `src/features/ui`. Catalogs and generators already in the repo are reused as-is. Old `dynamic-study` UI and `review/ReviewPrototype.tsx` are deleted at the end.

**Tech Stack:** Next.js 16 (static export), React 19, Tailwind 4, `motion`, `canvas-confetti`, `@capacitor/haptics`, Vitest, `@playwright/test`, Capacitor 7 Android.

**Spec:** `docs/superpowers/specs/2026-12-02-kawaii-nihongo-redesign-design.md`

All paths below are relative to `app/` unless they start with `docs/`.

## Global Constraints

- Keep `output: "export"`; no server code, no API routes.
- `npm run deploy` / `install:apk` scripts must keep working.
- Files 200-400 lines typical, 800 max.
- Never mutate state objects; return new copies.
- Japanese text never wraps: `white-space: nowrap` + `FitText` auto-shrink.
- Animate only `transform` / `opacity`; respect `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`).
- `localStorage` only read inside `useEffect` (no hydration mismatch).
- Storage key `kawaii-nihongo:progress:v2`; legacy key `japanese:n5-study-space:verb-knowledge` migrated once.
- Palette: sky `#a9d6f5 → #cfe7f7 → #f3f8fb`, card `#fffdf8`, ink `#2f4f6e`, accent `#5b9bd5`, outline `#8db8dc`, solid shadow `#a9c9e6`, pink `#fbe3ea`/`#b26580`, mint `#d4ece3`.
- Font: M PLUS Rounded 1c via `next/font/google` (weights 500, 700, 800), applied to the whole app.
- Swipe right = "Me lo sé", left = "No me lo sé". Streak to become known = 3. Wrong answer → `unknown`, streak 0.
- Exam round sizes 10 / 20 / Todas, default 20. Wrong question re-queued once, 3-5 positions later.
- Install heavy tools (Playwright browsers) on `E:\` via `PLAYWRIGHT_BROWSERS_PATH=E:\playwright-browsers`.
- Pre-existing uncommitted edits in `app/README.md` and `app/src/features/dynamic-study/verbExercises.ts` belong to the user: do not revert them; `verbExercises.ts` is superseded and deleted in Task 7.

## Review Focus

1. Two options in one exam question that are both correct (same text or same meaning) → never; test in Task 3 for all three sections over every item.
2. Corrupt / old-shape localStorage → app starts with empty progress, no crash; test in Task 2 (`loadProgress` with `"{bad"` and with `{"version":1}`).
3. Filter "Me los sé" with zero known items → empty-state screen with a button back to Clasificar, not a blank card; Playwright step in Task 8.
4. Long Japanese words (勉強する, 自転車, おもしろい) on a 360px screen → single line, no overflow; Playwright bounding-box check in Task 8.
5. Rapid double-tap on an answer or swipe → recorded once; test in Task 6 (`ExamScreen` ignores second choose while answered).

---

### Task 0: Setup

**Files:** Modify `package.json`, `.gitignore` (root `C:/Users/narmer/my_projects/japanese-v2/.gitignore`, create), `vitest.config.ts` (create)

- [ ] Create branch `feat/redesign` from `main`.
- [ ] Root `.gitignore` with `.superpowers/` and `.claude/settings.local.json`.
- [ ] `npm install` then `npm install motion canvas-confetti @capacitor/haptics` and `npm install -D @playwright/test @types/canvas-confetti`.
- [ ] `vitest.config.ts`: `resolve.alias { "@": "./src" }`, `test.include ["src/**/*.test.ts"]`.
- [ ] Run `npm test` → 32 passing. Run `npx cap sync android` → no error.
- [ ] Commit `chore: add motion, confetti, haptics, playwright deps`.

### Task 1: Catalog audit

**Files:** Create `src/features/catalog-audit.test.ts`; modify catalogs only where a test proves an error.

**Interfaces:** Consumes `getVerbCatalog`, `getVerbForm`, `n5AdjectiveCatalog`, `n5KanjiMemorandum`.

- [ ] Write tests:
  - `every verb form is non-empty and ends in valid kana` (all 16 targets × politeness).
  - `godan te/ta forms follow ending rules` (う/つ/る→って, む/ぶ/ぬ→んで, く→いて except 行く→行って, ぐ→いで, す→して).
  - `ichidan and irregular forms match known tables` for 食べる, 来る, する, 勉強する.
  - `adjective meaningEs unique or flagged` — list duplicates; duplicates allowed only if listed in an explicit `allowedDuplicateMeanings` array in the test.
  - `kanji meaningEs unique`, `kanji has at least one reading`.
- [ ] Run, fix catalog data that fails (not the tests), rerun green.
- [ ] Commit `fix: correct N5 catalog data found by audit`.

### Task 2: study-core

**Files:** Create `src/features/study-core/{types,shuffle,progress,deck,exam}.ts` and `{shuffle,progress,deck,exam}.test.ts`.

**Interfaces (Produces):**
```ts
// types.ts
export type SectionId = "verbs" | "adjectives" | "kanji";
export type Knowledge = "known" | "unknown";
export type ItemProgress = { state?: Knowledge; streak: number; seen: number; wrong: number };
export type SectionProgress = Record<string, ItemProgress>;
export type ProgressState = { version: 2; sections: Record<SectionId, SectionProgress> };
export type StudyItem = { id: string; section: SectionId; japanese: string; reading: string; romaji?: string; meaningEs: string; tag?: string };
export type ExamChoice = { id: string; label: string; sublabel?: string; lang: "ja" | "es" };
export type ExamDirection = "ja-es" | "es-ja" | "conjugate";
export type ExamQuestion = { key: string; itemId: string; section: SectionId; direction: ExamDirection;
  prompt: string; promptReading?: string; promptRomaji?: string; promptLang: "ja" | "es";
  badges: { label: string; value: string }[]; choices: ExamChoice[]; correctChoiceId: string;
  hint: string; explanation: string; isRetry?: boolean };
export type ExamFilter = "all" | "known" | "unknown";
export type RoundSize = 10 | 20 | "all";
export type Rng = () => number;
// shuffle.ts
export function shuffle<T>(items: readonly T[], rng?: Rng): T[];
// progress.ts
export const PROGRESS_KEY = "kawaii-nihongo:progress:v2";
export const LEGACY_VERB_KEY = "japanese:n5-study-space:verb-knowledge";
export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function emptyProgress(): ProgressState;
export function markItem(p: ProgressState, section: SectionId, itemId: string, state: Knowledge): ProgressState;
export function recordAnswer(p: ProgressState, section: SectionId, itemId: string, correct: boolean): ProgressState;
export function loadProgress(store: KeyValueStore): ProgressState;
export function saveProgress(store: KeyValueStore, p: ProgressState): void;
// deck.ts
export function buildClassifyDeck(items: StudyItem[], progress: SectionProgress, rng?: Rng): StudyItem[];
// exam.ts
export function filterItems(items: StudyItem[], progress: SectionProgress, filter: ExamFilter): StudyItem[];
export function buildRound(questions: ExamQuestion[], size: RoundSize, rng?: Rng): ExamQuestion[];
export function requeueWrong(round: ExamQuestion[], index: number, rng?: Rng): ExamQuestion[];
export type RoundResult = { correct: number; wrong: number; wrongItemIds: string[] };
```

- [ ] Tests (write first, watch fail, then implement):
  - shuffle: same multiset; input not mutated; with seeded rng deterministic; two `Math.random` shuffles of 50 ids differ.
  - markItem: sets state, resets streak to 0, original object unchanged.
  - recordAnswer: wrong → `unknown`, streak 0, wrong+1, seen+1; 3 correct in a row from `unknown` → `known`; 2 correct then wrong → streak 0.
  - loadProgress: missing → empty; `"{bad"` → empty and key removed; `{"version":1}` → empty; legacy `{"taberu":"known","nomu":"unknown"}` → verbs taberu known, nomu unknown, saved under v2 key, legacy key removed.
  - buildClassifyDeck: unmarked items all appear before marked ones; contains every item exactly once.
  - filterItems: known/unknown/all.
  - buildRound: size 20 of 50 → 20 unique keys; size "all" → all; size larger than pool → pool length.
  - requeueWrong: inserts `isRetry: true` copy with key `${key}#retry` at offset 3-5 (clamped to end); calling on a retry returns round unchanged.
- [ ] `npm test` green. Commit `feat: add study-core logic`.

### Task 3: Section adapters

**Files:** Create `src/features/sections/{verbs,adjectives,kanji,index}.ts`, `src/features/sections/sections.test.ts`.

**Interfaces:**
- Consumes Task 2 types; existing `getVerbCatalog`, `getVerbForm`, `verbExamTargets` logic (copy target list + labels from `dynamic-study/verbExercises.ts`), `n5AdjectiveCatalog`, `n5KanjiMemorandum`.
- Produces:
```ts
export type SectionDef = { id: SectionId; label: string; emoji: string;
  items(): StudyItem[]; questions(itemIds: string[], rng?: Rng): ExamQuestion[] };
export const sections: Record<SectionId, SectionDef>;
export const sectionOrder: SectionId[]; // ["verbs","adjectives","kanji"]
```
- Verbs: one question per verb × target(×politeness) as today, `direction "conjugate"`, prompt = dictionary form, badges Tiempo + Modo, 4 choices = correct + 3 other forms of same verb, deduped by text. Item `meaningEs` = first meaning before `;`.
- Adjectives / kanji: one question per item, direction chosen by rng (<0.5 `ja-es`, else `es-ja`); 4 choices; distractors exclude any item with same `meaningEs` or same `japanese`. Kanji item `japanese` = character, `reading` = kun[0] ?? on[0].

- [ ] Tests: for each section, for every item, every question has exactly 4 choices, unique labels, exactly one choice whose id is `correctChoiceId`, and (adjectives/kanji) no distractor shares meaning with the answer. `questions([])` → `[]`. Item ids unique per section.
- [ ] Commit `feat: add section adapters for verbs, adjectives, kanji`.

### Task 4: Design tokens and UI primitives

**Files:** Modify `src/app/layout.tsx`, `src/app/globals.css`. Create `src/features/ui/{SkyBackground,PuffyCard,PuffyButton,FitText,ProgressBar,SectionTabs}.tsx`, `src/features/ui/feedback.ts`.

**Interfaces (Produces):**
```ts
SkyBackground(): JSX            // fixed gradient + 3 drifting clouds (motion), aria-hidden
PuffyCard({ children, className?, tone?: "cream"|"mint"|"pink" }): JSX
PuffyButton({ children, onClick, variant: "primary"|"pink"|"plain", disabled?, className? }): JSX  // whileTap scale .94
FitText({ text, max: number, min: number, className? }): JSX   // nowrap, shrinks font until fits parent (ResizeObserver)
ProgressBar({ value: number, max: number }): JSX               // animated width via scaleX
SectionTabs({ active: SectionId, onChange(id: SectionId): void }): JSX // layoutId pill
// feedback.ts
export function celebrate(): void;     // small canvas-confetti burst, blue/pink/mint, skipped on reduced motion
export function haptic(kind: "light"|"success"|"error"): void; // @capacitor/haptics, try/catch no-op on web
```
- [ ] Tokens from Global Constraints as CSS vars + `@theme` colors (`--color-sky`, `--color-ink`, `--color-accent`, `--color-outline`, `--color-shadow`, `--color-cream`, `--color-pink`, `--color-pink-ink`, `--color-mint`); puffy shadow utility `.puffy` = `border:5px solid #fff; box-shadow:0 0 0 2px var(--color-outline),3px 5px 0 2px var(--color-shadow),0 14px 30px rgba(60,110,160,.18)`.
- [ ] Replace Geist/Noto with M PLUS Rounded 1c; wrap body children in `<MotionConfig reducedMotion="user">` via a client `Providers.tsx`.
- [ ] `npm run build` green. Commit `feat: add puffy azul design tokens and primitives`.

### Task 5: Classify screen

**Files:** Create `src/features/ui/SwipeCard.tsx`, `src/features/screens/ClassifyScreen.tsx`, `src/features/ui/useProgress.ts`.

**Interfaces:**
```ts
// useProgress.ts (client hook)
export function useProgress(): { progress: ProgressState; ready: boolean;
  mark(section: SectionId, id: string, s: Knowledge): void;
  answer(section: SectionId, id: string, correct: boolean): void };  // loads in useEffect, saves on change
SwipeCard({ item: StudyItem, onDecide(s: Knowledge): void, showMeaning: boolean }): JSX
ClassifyScreen({ section: SectionId, items: StudyItem[], progress: SectionProgress,
  onMark(id: string, s: Knowledge): void, onDone(): void }): JSX
```
- SwipeCard: `drag="x"`, rotate = x/20, stamp opacity from x (right "ME LO SÉ!", left "NO ME LO SÉ"), release beyond ±110px or velocity >500 flies off and calls `onDecide`; else springs back. Japanese via `FitText max 72 min 36`.
- ClassifyScreen: deck from `buildClassifyDeck` built once on mount; shows top 2 cards stacked (back one rotated -4deg scale .94), buttons below call same decide; "Deshacer" restores previous card and previous state; counter `n/total` + ProgressBar + `✓ known · ✗ unknown`; at end shows "¡Clasificaste todo!" with "Barajar otra vez" (rebuild deck) and "Ir al examen".
- [ ] Commit `feat: add swipe classify screen`.

### Task 6: Exam and results

**Files:** Create `src/features/ui/ChoiceGrid.tsx`, `src/features/screens/{ExamSetup,ExamScreen,ResultScreen}.tsx`.

**Interfaces:**
```ts
ExamSetup({ section, counts: { all: number; known: number; unknown: number },
  onStart(filter: ExamFilter, size: RoundSize): void }): JSX
ExamScreen({ round: ExamQuestion[], onAnswer(itemId: string, correct: boolean): void,
  onFinish(result: RoundResult): void, onExit(): void }): JSX
ResultScreen({ result: RoundResult, total: number, onRetryWrong(): void, onAgain(): void, onHome(): void }): JSX
ChoiceGrid({ choices: ExamChoice[], correctId: string, picked: string | null, onPick(id: string): void }): JSX
```
- ExamScreen: one answer per question (ignore picks while `picked !== null`); correct → green pop + `celebrate()` every 5th streak + `haptic("success")`; wrong → shake + pink + `haptic("error")` + `requeueWrong`; explanation panel slides up; "Siguiente" advances with AnimatePresence slide. Pista button reveals reading/romaji/hint. Retry questions count toward result only once (first attempt).
- ExamSetup: three filter chips with counts (disabled when 0, with text "Clasifica primero"), size chips 10/20/Todas.
- ResultScreen: animated count-up score, list of failed items, buttons.
- [ ] Test (`ExamScreen.logic.test.ts` against an extracted pure reducer `examReducer(state, action)` in `src/features/screens/examReducer.ts`): double pick records once; wrong pick requeues; finish result counts first attempts only.
- [ ] Commit `feat: add exam, setup and results screens`.

### Task 7: App shell, marks, cleanup

**Files:** Create `src/features/screens/{AppShell,SectionHome,MarksScreen}.tsx`; modify `src/app/page.tsx`; delete `src/features/dynamic-study/`, `src/features/review/`.

**Interfaces:**
```ts
type Screen = { name: "home" } | { name: "classify" } | { name: "exam-setup" }
  | { name: "exam"; round: ExamQuestion[] } | { name: "result"; result: RoundResult; round: ExamQuestion[] } | { name: "marks" };
AppShell(): JSX  // SkyBackground, header title "Kawaii Nihongo owo", SectionTabs, AnimatePresence between screens, Redes dialog (links from old DynamicStudySpace aboutLinks)
SectionHome({ section, stats: { total; known; unknown }, onClassify, onExam, onMarks }): JSX
MarksScreen({ section, items: StudyItem[], progress: SectionProgress, onMark(id, s): void, onBack(): void }): JSX  // list with segmented toggle, search box
```
- Switching tab returns to that section's home. Android back button (Capacitor `App` not required; use `popstate`) is out of scope.
- [ ] Delete old UI; `npm test`, `npm run lint`, `npm run build` all green.
- [ ] Commit `feat: new app shell; remove old study space`.

### Task 8: Playwright QA loop

**Files:** Create `playwright.config.ts`, `e2e/flows.spec.ts`, `e2e/layout.spec.ts`.

- [ ] Config: `webServer` = `npx serve out -l 4321` (after `npm run build`), projects `phone-360` (360×800) and `phone-412` (412×915), screenshots to `e2e/screenshots/`.
- [ ] flows: for each section → Clasificar 5 cards (3 by drag, 2 by button) → Examen "Todos" 10 → answer all → results visible; "Me los sé" with fresh storage shows disabled chip; reload keeps progress.
- [ ] layout: every element `[data-ja]` has `scrollWidth <= clientWidth` and single line height; no horizontal page scroll.
- [ ] Loop: run, inspect screenshots, fix, rerun until green and screenshots look right. Commit `test: add playwright e2e and layout checks`.

### Task 9: Ship APK

- [ ] `npm run deploy` (build + sync + assembleDebug) succeeds; report APK path.
- [ ] Final whole-branch review; commit any fixes.
