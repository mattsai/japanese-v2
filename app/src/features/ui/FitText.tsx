"use client";

import { useLayoutEffect, useRef } from "react";

/** Single-line text that shrinks its font size (max -> min px) until it fits its parent's width. */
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
      // The span is capped at the parent's content width (max-w-full), so overflow shows as scrollWidth > clientWidth.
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
    return () => observer.disconnect();
  }, [text, max, min]);

  return (
    <span
      ref={ref}
      data-ja
      className={`inline-block max-w-full whitespace-nowrap ${className}`}
      style={{ fontSize: max }}
    >
      {text}
    </span>
  );
}
