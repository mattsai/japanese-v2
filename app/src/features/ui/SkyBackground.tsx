"use client";

import { motion } from "motion/react";

const CLOUDS = [
  { width: 120, height: 34, top: "14%", left: "-28px", drift: 18, duration: 11, delay: 0 },
  { width: 80, height: 26, top: "20%", right: "8%", drift: -14, duration: 13, delay: 3 },
  { width: 110, height: 32, top: "82%", right: "-24px", drift: -20, duration: 12, delay: 5 },
] as const;

export function SkyBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: "linear-gradient(180deg,var(--sky-top) 0%,var(--sky-mid) 45%,var(--sky-bottom) 100%)" }}
    >
      {CLOUDS.map(({ drift, duration, delay, ...pos }, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white opacity-85 blur-[0.5px]"
          style={pos}
          animate={{ x: [0, drift, 0] }}
          transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
