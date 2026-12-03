"use client";

import { useLayoutEffect, useRef } from "react";

/** Single-line text shrunk (max -> min px) to fit its parent. Contract: parent needs a definite width (flex children: min-w-0). */
export function FitText({
  text,
  max,
  min,
  className = "",
}: {
  text: string;
  max: number;
  min: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    const fit = () => {
      // The span is a full-width block, so overflow shows as scrollWidth > clientWidth.
      const fits = (size: number) => {
        el.style.fontSize = `${size}px`;
        return el.scrollWidth <= el.clientWidth;
      };
      if (fits(max)) return;
      // Binary search the largest whole px size that fits.
      let lo = min;
      let hi = max;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      el.style.fontSize = `${lo}px`;
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(parent);

    // Web fonts change glyph widths after load, so re-fit once they arrive.
    const fonts = typeof document !== "undefined" && "fonts" in document ? document.fonts : null;
    let active = true;
    void fonts?.ready.then(() => {
      if (active) fit();
    });
    fonts?.addEventListener("loadingdone", fit);

    return () => {
      active = false;
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", fit);
    };
  }, [text, max, min]);

  return (
    <span
      ref={ref}
      data-ja
      // overflow-x clip keeps descenders visible; hidden (+ small padding) is the fallback.
      className={`block w-full overflow-hidden py-[0.08em] whitespace-nowrap supports-[overflow:clip]:overflow-x-clip supports-[overflow:clip]:overflow-y-visible ${className}`}
      style={{ fontSize: max, textAlign: "inherit" }}
    >
      {text}
    </span>
  );
}
