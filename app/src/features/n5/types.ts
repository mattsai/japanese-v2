/** Word-list source: open-anki-jlpt-decks n5.csv (MIT, from tanos.co.uk). Spanish and sentences are hand-written. */
export type N5Category =
  | "noun"
  | "time"
  | "place"
  | "person"
  | "pronoun"
  | "question"
  | "adverb"
  | "number"
  | "counter"
  | "katakana"
  | "expression"
  | "na-adjective"
  | "other";

export type N5Word = {
  /** "n5v-<romaji>", unique. */
  id: string;
  japanese: string;
  /** Kana only. */
  reading: string;
  romaji: string;
  meaningEs: string;
  category: N5Category;
  /** N5-level sentence, phrases separated by spaces; contains `japanese` exactly once, wrapped in 【】. */
  sentence: string;
  /** Spanish translation of the sentence. */
  sentenceEs: string;
};

export type N5GrammarQuestion = {
  /** Contains the blank （　） exactly once. Phrases separated by spaces. */
  sentence: string;
  answer: string;
  /** Three wrong options; each must be clearly wrong in this sentence. */
  distractors: [string, string, string];
  sentenceEs: string;
};

export type N5GrammarPoint = {
  /** "n5g-<slug>", unique. */
  id: string;
  /** e.g. "〜てください". */
  pattern: string;
  /** Kana reading of the pattern. */
  reading: string;
  meaningEs: string;
  /** One or two Spanish sentences: when and how to use it. Shown as the hint and explanation. */
  explanation: string;
  questions: N5GrammarQuestion[];
};
