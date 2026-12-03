import { getVerbCatalog, getVerbForm } from "../verb-practice";
import { shuffle } from "../study-core/shuffle";
import type { ExamQuestion, Rng, StudyItem } from "../study-core/types";
import type { VerbCatalogEntry, VerbFormTarget, VerbPoliteness } from "../../types/verb-practice";
import type { SectionDef } from "./index";

// Target list, labels and hints ported from the superseded dynamic-study/verbExercises.ts.
const verbTargets: VerbFormTarget[] = [
  "present-future", "past", "negative", "past-negative", "te-form", "te-kara", "progressive",
  "te-kudasai", "te-mo-ii", "te-wa-ikemasen", "naide-kudasai", "nakute-mo-ii", "tai",
  "mashou", "masen-ka", "nagara",
];
const politenesses: VerbPoliteness[] = ["formal", "informal"];
const targetsWithPoliteness = new Set<VerbFormTarget>(["present-future", "past", "negative", "past-negative", "progressive"]);
const targetUsesPoliteness = (t: VerbFormTarget) => targetsWithPoliteness.has(t);

const targetLabels: Record<VerbFormTarget, string> = {
  "present-future": "presente/futuro",
  past: "pasado",
  negative: "negativo",
  "past-negative": "pasado negativo",
  "te-form": "forma te",
  "te-kara": "después de hacer / てから",
  progressive: "acción en curso / ている",
  "te-kudasai": "pide algo / てください",
  "te-mo-ii": "puedes hacerlo / てもいいです",
  "te-wa-ikemasen": "no se puede / てはいけません",
  "naide-kudasai": "pide no hacerlo / ないでください",
  "nakute-mo-ii": "puedes no hacerlo / なくてもいいです",
  tai: "quiero hacerlo / たいです",
  mashou: "hagamos / ましょう",
  "masen-ka": "invitar suave / ませんか",
  nagara: "hacer mientras / ながら",
};

const politenessLabels: Record<VerbPoliteness, string> = {
  formal: "formal",
  informal: "informal",
};


function verbDetailsByTarget(target: VerbFormTarget) {
  if (target === "present-future") {
    return [{ label: "Tiempo", value: "presente/futuro" }];
  }

  if (target === "past") {
    return [{ label: "Tiempo", value: "pasado" }];
  }

  if (target === "negative") {
    return [{ label: "Tiempo", value: "presente negativo" }];
  }

  if (target === "past-negative") {
    return [{ label: "Tiempo", value: "pasado negativo" }];
  }

  if (target === "progressive") {
    return [{ label: "Tiempo", value: "presente continuo" }];
  }

  if (target === "te-form") {
    return [{ label: "Tiempo", value: "forma te" }];
  }

  if (target === "te-kara") {
    return [{ label: "Tiempo", value: "después de hacer" }];
  }

  if (target === "te-kudasai") {
    return [{ label: "Tiempo", value: "petición" }];
  }

  if (target === "te-mo-ii") {
    return [{ label: "Tiempo", value: "permiso" }];
  }

  if (target === "te-wa-ikemasen") {
    return [{ label: "Tiempo", value: "prohibición" }];
  }

  if (target === "naide-kudasai") {
    return [{ label: "Tiempo", value: "petición negativa" }];
  }

  if (target === "nakute-mo-ii") {
    return [{ label: "Tiempo", value: "permiso negativo" }];
  }

  if (target === "tai") {
    return [{ label: "Tiempo", value: "quiero hacer" }];
  }

  if (target === "mashou") {
    return [{ label: "Tiempo", value: "hagamos" }];
  }

  if (target === "masen-ka") {
    return [{ label: "Tiempo", value: "invitación" }];
  }

  if (target === "nagara") {
    return [{ label: "Tiempo", value: "mientras" }];
  }

  return [{ label: "Tiempo", value: "presente/futuro" }];
}

function buildVerbHint(
  target: VerbFormTarget,
  politeness?: VerbPoliteness,
) {
  const timeLabel = verbDetailsByTarget(target)[0].value;

  return `En Tiempo ${timeLabel}: ${verbHintFormLabel(target, politeness)}.`;
}

function verbHintFormLabel(target: VerbFormTarget, politeness?: VerbPoliteness) {
  if (target === "present-future") {
    return politeness === "formal" ? "Forma MASU" : "Forma diccionario";
  }

  if (target === "past") {
    return politeness === "formal" ? "Forma MASU pasada" : "Forma TA";
  }

  if (target === "negative") {
    return politeness === "formal" ? "Forma MASU negativa" : "Forma NAI";
  }

  if (target === "past-negative") {
    return politeness === "formal" ? "Forma MASU negativa pasada" : "Forma NAKATTA";
  }

  if (target === "te-form") {
    return "Forma TE";
  }

  if (target === "te-kara") {
    return "Forma TE + から";
  }

  if (target === "progressive") {
    return politeness === "formal" ? "Forma TE + います" : "Forma TE + いる";
  }

  if (target === "te-kudasai") {
    return "Forma TE + ください";
  }

  if (target === "te-mo-ii") {
    return "Forma TE + もいいです";
  }

  if (target === "te-wa-ikemasen") {
    return "Forma TE + はいけません";
  }

  if (target === "naide-kudasai") {
    return "Forma NAI + でください";
  }

  if (target === "nakute-mo-ii") {
    return "Forma NAI + くてもいいです";
  }

  if (target === "tai") {
    return "Raíz MASU + たいです";
  }

  if (target === "mashou") {
    return "Raíz MASU + ましょう";
  }

  if (target === "masen-ka") {
    return "Raíz MASU + ませんか";
  }

  return "Raíz MASU + ながら";
}

function buildVerbExplanation(
  verb: VerbCatalogEntry,
  target: VerbFormTarget,
  politeness?: VerbPoliteness,
) {
  const answer = getVerbForm(verb, target, politeness);

  if (target === "te-form") {
    return `${answer} es la forma te de ${verb.kanji}. Sirve para conectar acciones y para estructuras N5 como てください, てもいいです y ている.`;
  }

  if (!targetUsesPoliteness(target)) {
    return `${answer} es ${targetLabels[target]} para ${verb.kanji} (${verb.meaningEs}).`;
  }

  return `${answer} es ${targetLabels[target]} en modo ${politenessLabels[politeness ?? "formal"]} para ${verb.kanji} (${verb.meaningEs}).`;
}


function defaultModeByTarget(target: VerbFormTarget): VerbPoliteness {
  const formal: VerbFormTarget[] = ["te-kudasai", "te-mo-ii", "te-wa-ikemasen", "naide-kudasai", "nakute-mo-ii", "tai", "mashou", "masen-ka"];
  return formal.includes(target) ? "formal" : "informal";
}


function allForms(verb: VerbCatalogEntry): string[] {
  const f = verb.forms;
  return [
    f.presentFuture.formal, f.presentFuture.informal, f.past.formal, f.past.informal,
    f.negative.formal, f.negative.informal, f.pastNegative.formal, f.pastNegative.informal,
    f.teForm, f.teKara, f.progressive.formal, f.progressive.informal, f.teKudasai, f.teMoIi,
    f.teWaIkemasen, f.naideKudasai, f.nakuteMoIi, f.tai, f.mashou, f.masenKa, f.nagara,
  ];
}

const firstMeaning = (verb: VerbCatalogEntry) => verb.meaningEs.split(";")[0].trim();

const items = (): StudyItem[] =>
  getVerbCatalog().map((v) => ({
    id: v.id,
    section: "verbs",
    japanese: v.kanji,
    reading: v.kana,
    romaji: v.romaji,
    meaningEs: firstMeaning(v),
    tag: v.group,
  }));

function buildQuestion(verb: VerbCatalogEntry, target: VerbFormTarget, politeness: VerbPoliteness | undefined, rng: Rng): ExamQuestion {
  const correct = getVerbForm(verb, target, politeness);
  // ある/いる have no natural ている form, so it can't appear as a distractor either.
  const progressive = verb.tags.includes("existence") ? [verb.forms.progressive.formal, verb.forms.progressive.informal] : [];
  const pool = allForms(verb).filter((f, i, all) => f !== correct && all.indexOf(f) === i && !progressive.includes(f));
  const distractors = shuffle(pool, rng).slice(0, 3);
  const choices = shuffle(
    [
      { id: "correct", label: correct, lang: "ja" as const },
      ...distractors.map((label, i) => ({ id: `d${i}`, label, lang: "ja" as const })),
    ],
    rng,
  );
  return {
    key: `${verb.id}:${target}${politeness ? ":" + politeness : ""}`,
    itemId: verb.id,
    section: "verbs",
    direction: "conjugate",
    prompt: verb.kanji,
    promptReading: verb.kana,
    promptRomaji: verb.romaji,
    promptLang: "ja",
    badges: [
      { label: "Tiempo", value: verbDetailsByTarget(target)[0].value },
      { label: "Modo", value: politenessLabels[politeness ?? defaultModeByTarget(target)] },
    ],
    choices,
    correctChoiceId: "correct",
    hint: buildVerbHint(target, politeness),
    explanation: buildVerbExplanation(verb, target, politeness),
  };
}

export const verbs: SectionDef = {
  id: "verbs",
  label: "Verbos",
  emoji: "🏃",
  items,
  questions(itemIds: string[], rng: Rng = Math.random): ExamQuestion[] {
    const wanted = new Set(itemIds);
    return getVerbCatalog()
      .filter((v) => wanted.has(v.id))
      .flatMap((verb) =>
        verbTargets
          .filter((t) => !(t === "progressive" && verb.tags.includes("existence")))
          .flatMap((t) =>
            targetUsesPoliteness(t) ? politenesses.map((p) => buildQuestion(verb, t, p, rng)) : [buildQuestion(verb, t, undefined, rng)],
          ),
      );
  },
};
