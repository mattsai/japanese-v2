"use client";

type Tone = "cream" | "mint" | "pink";

const TONES: Record<Tone, string> = {
  cream: "bg-cream text-ink",
  mint: "bg-mint text-ink",
  pink: "bg-pink text-pink-ink",
};

export function PuffyCard({
  children,
  className = "",
  tone = "cream",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: Tone;
}) {
  return <div className={`puffy rounded-[28px] ${TONES[tone]} ${className}`}>{children}</div>;
}
