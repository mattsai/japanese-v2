import { grammar1 } from "./grammar-1";
import { grammar2 } from "./grammar-2";
import type { N5GrammarPoint, N5Word } from "./types";
import { vocab1 } from "./vocab-1";
import { vocab2 } from "./vocab-2";
import { vocab3 } from "./vocab-3";
import { vocab4 } from "./vocab-4";
import { vocab5 } from "./vocab-5";

export const n5Vocab: N5Word[] = [...vocab1, ...vocab2, ...vocab3, ...vocab4, ...vocab5];
export const n5Grammar: N5GrammarPoint[] = [...grammar1, ...grammar2];
