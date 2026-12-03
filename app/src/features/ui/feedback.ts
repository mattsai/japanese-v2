import confetti from "canvas-confetti";

const COLORS = ["#5b9bd5", "#9ccbee", "#fbe3ea", "#f4b6c8", "#d4ece3", "#ffffff"];

function prefersReducedMotion(): boolean {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Small celebratory confetti burst. Skipped when the user prefers reduced motion. */
export function celebrate(): void {
  if (prefersReducedMotion()) return;
  void confetti({
    particleCount: 60,
    spread: 70,
    startVelocity: 32,
    scalar: 0.9,
    ticks: 140,
    origin: { y: 0.65 },
    colors: COLORS,
    disableForReducedMotion: true,
  });
}

type HapticKind = "light" | "success" | "error";

/** Same patterns as MainActivity.AndroidHaptics (ms: wait, buzz, wait, buzz). */
const PATTERNS: Record<HapticKind, number | number[]> = {
  light: 20,
  success: [0, 35, 65, 21],
  error: [0, 27, 45, 50],
};

declare global {
  interface Window {
    /** Injected by the APK's MainActivity via addJavascriptInterface. */
    AndroidHaptics?: { vibrate(kind: string): void };
  }
}

/** Haptic tap: native bridge in the APK, Vibration API on web, silent no-op otherwise. */
export function haptic(kind: HapticKind): void {
  try {
    if (typeof window === "undefined") return;
    if (window.AndroidHaptics) window.AndroidHaptics.vibrate(kind);
    else if (typeof navigator.vibrate === "function") navigator.vibrate(PATTERNS[kind]);
  } catch {
    // ponytail: haptics are decorative; failure must never break the UI.
  }
}
