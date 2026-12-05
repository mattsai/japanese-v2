import type {
  VerbCatalogEntry,
  VerbFormTarget,
  VerbPoliteness,
} from "@/types/verb-practice";
import { n5VerbCatalog } from "./catalog";

export function getVerbCatalog(): readonly VerbCatalogEntry[] {
  return n5VerbCatalog;
}

export function getVerbForm(
  verb: VerbCatalogEntry,
  target: VerbFormTarget,
  politeness: VerbPoliteness = "formal",
): string {
  switch (target) {
    case "te-form":
      return verb.forms.teForm;
    case "te-kara":
      return verb.forms.teKara;
    case "te-kudasai":
      return verb.forms.teKudasai;
    case "te-mo-ii":
      return verb.forms.teMoIi;
    case "te-wa-ikemasen":
      return verb.forms.teWaIkemasen;
    case "naide-kudasai":
      return verb.forms.naideKudasai;
    case "nakute-mo-ii":
      return verb.forms.nakuteMoIi;
    case "tai":
      return verb.forms.tai;
    case "mashou":
      return verb.forms.mashou;
    case "masen-ka":
      return verb.forms.masenKa;
    case "nagara":
      return verb.forms.nagara;
    default: {
      const formKey = targetToFormKey(target);
      return verb.forms[formKey][politeness];
    }
  }
}

function targetToFormKey(target: Exclude<
  VerbFormTarget,
  | "te-form"
  | "te-kara"
  | "te-kudasai"
  | "te-mo-ii"
  | "te-wa-ikemasen"
  | "naide-kudasai"
  | "nakute-mo-ii"
  | "tai"
  | "mashou"
  | "masen-ka"
  | "nagara"
>) {
  switch (target) {
    case "present-future":
      return "presentFuture";
    case "past":
      return "past";
    case "negative":
      return "negative";
    case "past-negative":
      return "pastNegative";
    case "progressive":
      return "progressive";
  }
}
