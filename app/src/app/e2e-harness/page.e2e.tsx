"use client";

// Test-only route: next.config.ts only picks up *.e2e.tsx pages when NEXT_PUBLIC_E2E=1
// (Playwright's webServer builds that variant into out-e2e/), so it never ships in the APK.
import { useMemo, useSyncExternalStore } from "react";
import { sectionOrder, sections } from "@/features/sections";
import type { ExamChoice, ExamQuestion, SectionId } from "@/features/study-core/types";
import { ChoiceGrid } from "@/features/ui/ChoiceGrid";
import { MAX_JA_ONE_COLUMN, MAX_JA_PROMPT, MAX_JA_TWO_COLUMN } from "@/features/ui/fitLimits";
import { QuestionCard } from "@/features/ui/QuestionCard";

const noop = () => {};

/** Every question of a section for a fixed rng (rng < 0.5 and >= 0.5 cover both directions). */
function allQuestions(section: SectionId, rng: number): ExamQuestion[] {
  const def = sections[section];
  return def.questions(def.items().map((i) => i.id), () => rng);
}

const ja = (labels: string[]): ExamChoice[] => labels.map((label, i) => ({ id: `c${i}`, label, lang: "ja" }));

function synthetic(label: string, prompt: string): ExamQuestion {
  return {
    key: label,
    itemId: label,
    section: "verbs",
    direction: "ja-es",
    prompt,
    promptLang: "ja",
    badges: [],
    choices: [],
    correctChoiceId: "c0",
    hint: "",
    explanation: "",
  };
}

/** Worst cases: the guard limits themselves, plus the longest real labels/prompts of the catalog. */
function limitCases(): Case[] {
  const wide = (n: number) => "勉強".repeat(n).slice(0, n);
  const all = sectionOrder.flatMap((s) => [...allQuestions(s, 0.1), ...allQuestions(s, 0.9)]);
  const labels = [...new Set(all.flatMap((q) => q.choices.filter((c) => c.lang === "ja").map((c) => c.label)))];
  const byLength = (a: string, b: string) => b.length - a.length;
  const longest = labels.sort(byLength).slice(0, 4);
  const longestShort = labels.filter((l) => l.length <= MAX_JA_TWO_COLUMN).slice(0, 4);
  const longestPrompt = all.filter((q) => q.promptLang === "ja" && q.promptStyle !== "sentence").map((q) => q.prompt).sort(byLength)[0] ?? "";
  return [
    { q: synthetic("limit-1col", wide(MAX_JA_PROMPT)), choices: ja([1, 2, 3, 4].map(() => wide(MAX_JA_ONE_COLUMN))) },
    { q: synthetic("limit-2col", wide(MAX_JA_PROMPT)), choices: ja([1, 2, 3, 4].map(() => wide(MAX_JA_TWO_COLUMN))) },
    { q: synthetic("real-1col", longestPrompt), choices: ja(longest) },
    { q: synthetic("real-2col", longestPrompt), choices: ja(longestShort) },
  ];
}

type Case = { q: ExamQuestion; choices: ExamChoice[] };

function casesFor(search: string): { cases: Case[]; total: number } {
  if (!search) return { cases: [], total: -1 }; // prerender / before hydration
  const p = new URLSearchParams(search);
  if (p.get("mode") === "limits") {
    const limit = limitCases();
    return { cases: limit, total: limit.length };
  }
  const qs = allQuestions(p.get("section") as SectionId, Number(p.get("rng")));
  const offset = Number(p.get("offset") ?? 0);
  const cases = qs.slice(offset, offset + Number(p.get("limit") ?? 100)).map((q) => ({ q, choices: q.choices }));
  return { cases, total: qs.length };
}

const noSubscribe = () => noop;

export default function Harness() {
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => "");
  const { cases, total } = useMemo(() => casesFor(search), [search]);

  // Same width wrapper as AppShell.
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-6 px-4 py-4" data-total={total}>
      {cases.map(({ q, choices }) => (
        <div key={q.key} data-testid="harness-case" data-key={q.key} className="flex flex-col gap-4">
          <QuestionCard q={q} showKana showRomaji showHint={false} />
          <ChoiceGrid choices={choices} correctId={q.correctChoiceId} picked={null} onPick={noop} />
        </div>
      ))}
    </div>
  );
}
