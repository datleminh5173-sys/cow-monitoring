import { useEffect, useRef, useState } from "react";

/**
 * Animate a number from 0 → target once it scrolls into view.
 * Used for the hero / KPI figures so they "count up" like a broadcast graphic.
 */
export function useCountUp<T extends HTMLElement = HTMLSpanElement>(target: number, duration = 1400) {
  const ref = useRef<T>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const run = () => {
      if (started.current) return;
      started.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        // easeOutExpo for a decisive settle
        const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        setValue(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && run()),
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, duration]);

  return { ref, value };
}

/** Format a count-up value with thousands separators + fixed decimals. */
export function fmt(n: number, decimals = 0) {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
