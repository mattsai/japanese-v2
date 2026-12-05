# N5 exam, exam modes and difficulty — design

**Why:** knowing the app's N5 kanji, verbs and adjectives covered ~25–30% of what JLPT N5 tests. The goal is a
mock-style N5 section with lots of examples, plus a "real" exam mode and timed difficulty across the app.

## What was decided (by the user)
- New **N5** section: JLPT-style questions — 文字 (reading of an underlined word in a sentence), 語彙 (fill the
  blank with the right word), 文法 (fill the blank with the right particle/form). Reading and listening out of scope.
- Exam options for every section: **mode** Práctica / Real, **size** 10 / 20 / custom / Todas.
- **Difficulty = time per question**, only for word sections (verbs, adjectives, kanji): Fácil no timer,
  Medio 10 s, Difícil 5 s. N5 is always untimed (sentences take longer to read).
- Content approach: **mix** — word list from an open N5 list, Spanish and all sentences hand-written.

## Approaches considered
1. All hand-written — natural, but the "which words are N5" list would come from memory and miss words.
2. All generated from open data (JLPT lists + Tatoeba) — rejected: English-only, and auto-built blanks often
   have two right answers.
3. **Mix (chosen)** — complete word list from data, quality from hand-written Spanish/sentences, validated by tests.

## Implementation calls (mine)
- Word list: `open-anki-jlpt-decks` n5.csv (MIT, data from tanos.co.uk); raw copy in `E:\agents\data\jlpt-n5`.
  Verbs/adjectives missing from the existing sections were added there (29 verbs, 5 adjectives), not to N5.
- Content: 514 words (`src/features/n5/vocab-*.ts`), 47 grammar points / 263 sentences (`grammar-*.ts`).
- 語彙 questions always show the Spanish translation: that is what makes a blank have exactly one answer.
- 文字 distractors: up to two JLPT-style slips of the real reading (っ, long vowel, dakuten) + other readings.
- Real mode: no hints, no per-question feedback (the pick is shown neutrally, then auto-advance), no retries;
  pass mark **60%** (`PASS_PCT`); results show 合格/不合格 and a per-type breakdown (`RoundResult.byKind`).
- Timeout = wrong answer (`TIMEOUT` choice id); in Práctica the sheet says "¡Se acabó el tiempo!".
- Same spelling + different reading counts as a different word (人 ひと / 人 じん).

## Left open
- Per-section JLPT minimum scores in Real mode (single 60% mark for now).
- Content is checked for format by tests and was re-read by its writers, not by a native speaker.
