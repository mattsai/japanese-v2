export type SectionId = "verbs" | "adjectives" | "kanji" | "n5";
export type Knowledge = "known" | "unknown";
/** `manual`: the user chose `state` (Classify / Mis marcas); exam answers then never override it. */
export type ItemProgress = { state?: Knowledge; manual?: boolean; streak: number; seen: number; wrong: number };
export type SectionProgress = Record<string, ItemProgress>;
export type ProgressState = { version: 2; sections: Record<SectionId, SectionProgress> };
export type StudyItem = {
  id: string;
  section: SectionId;
  japanese: string;
  reading: string;
  romaji?: string;
  meaningEs: string;
  tag?: string;
};
export type ExamChoice = { id: string; label: string; sublabel?: string; lang: "ja" | "es" };
export type ExamDirection = "ja-es" | "es-ja" | "conjugate";
export type ExamQuestion = {
  key: string;
  itemId: string;
  section: SectionId;
  direction: ExamDirection;
  prompt: string;
  promptReading?: string;
  promptRomaji?: string;
  promptLang: "ja" | "es";
  /** "sentence": a wrapping JLPT-style sentence; 【word】 is underlined, （　） is the blank. */
  promptStyle?: "sentence";
  /** Always-visible line under the prompt (e.g. the Spanish translation that makes a blank unambiguous). */
  promptNote?: string;
  /** Question type for the results breakdown (defaults to the first badge's value). */
  kind?: string;
  badges: { label: string; value: string }[];
  choices: ExamChoice[];
  correctChoiceId: string;
  hint: string;
  explanation: string;
  isRetry?: boolean;
};
export type ExamFilter = "all" | "known" | "unknown";
export type RoundSize = number | "all";
export type ExamMode = "practice" | "real";
/** Seconds per question; 0 = no timer. */
export type TimeLimit = 0 | 10 | 5;
export type Rng = () => number;
