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

/** Native haptic tap on Android; silent no-op on web or when the plugin is unavailable. */
export function haptic(kind: "light" | "success" | "error"): void {
  void (async () => {
    try {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
      if (kind === "light") await Haptics.impact({ style: ImpactStyle.Light });
      else
        await Haptics.notification({
          type: kind === "success" ? NotificationType.Success : NotificationType.Error,
        });
    } catch {
      // ponytail: haptics are decorative; failure must never break the UI.
    }
  })();
}
