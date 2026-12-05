export type VerbFormTarget =
  | "present-future"
  | "past"
  | "negative"
  | "past-negative"
  | "te-form"
  | "te-kara"
  | "progressive"
  | "te-kudasai"
  | "te-mo-ii"
  | "te-wa-ikemasen"
  | "naide-kudasai"
  | "nakute-mo-ii"
  | "tai"
  | "mashou"
  | "masen-ka"
  | "nagara";

export type VerbPoliteness = "formal" | "informal";

export type VerbGroup = "ichidan" | "godan" | "irregular";

export type VerbFormPair = {
  formal: string;
  informal: string;
};

export type VerbPracticeForms = {
  presentFuture: VerbFormPair;
  past: VerbFormPair;
  negative: VerbFormPair;
  pastNegative: VerbFormPair;
  teForm: string;
  teKara: string;
  progressive: VerbFormPair;
  teKudasai: string;
  teMoIi: string;
  teWaIkemasen: string;
  naideKudasai: string;
  nakuteMoIi: string;
  tai: string;
  mashou: string;
  masenKa: string;
  nagara: string;
};

export type VerbCatalogEntry = {
  id: string;
  kanji: string;
  kana: string;
  romaji: string;
  meaningEs: string;
  meaningEn: string;
  group: VerbGroup;
  forms: VerbPracticeForms;
  hints: {
    meaning: string;
    conjugation: Partial<Record<VerbFormTarget, string>>;
  };
  explanation: Partial<Record<VerbFormTarget | "meaning", string>>;
  tags: string[];
};
