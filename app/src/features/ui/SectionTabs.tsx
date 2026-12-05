"use client";

import { motion } from "motion/react";
import type { SectionId } from "@/features/study-core/types";

// ponytail: hardcoded until src/features/sections exposes labels; swap to that import then.
const TABS: { id: SectionId; label: string; emoji: string }[] = [
  { id: "verbs", label: "Verbos", emoji: "🏃" },
  { id: "adjectives", label: "Adjetivos", emoji: "🌸" },
  { id: "kanji", label: "Kanji", emoji: "🈁" },
  { id: "n5", label: "N5", emoji: "🎌" },
];

export function SectionTabs({
  active,
  onChange,
}: {
  active: SectionId;
  onChange(id: SectionId): void;
}) {
  return (
    <div
      role="tablist"
      className="flex gap-1 rounded-full bg-white/85 p-1 text-xs font-extrabold text-ink-soft shadow-[0_0_0_2px_var(--color-outline),0_4px_12px_rgba(60,110,160,.12)]"
    >
      {TABS.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            className={`relative flex-1 rounded-full px-2 py-2 transition-colors ${selected ? "text-white" : ""}`}
          >
            {selected && (
              <motion.span
                layoutId="section-tab-pill"
                className="absolute inset-0 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative whitespace-nowrap">
              <span aria-hidden>{tab.emoji}</span> {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
