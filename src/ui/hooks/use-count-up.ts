import { useEffect, useRef, useState } from "react";

import { formatFigure } from "@/utils/string.util";

// Counts a figure up from its last shown value when it changes, keeping the
// target's decimal places. Reduced motion, and values that are not numbers,
// show the target at once.
export function useCountUp(target: number, duration = 700): string {
  const decimals = Number.isFinite(target)
    ? (String(target).split(".")[1] || "").length
    : 0;
  // Start from zero, unless motion is reduced or there is no number yet.
  const [shown, setShown] = useState<number>(() =>
    Number.isFinite(target) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : target,
  );
  const from = useRef<number>(0);

  useEffect(() => {
    const start = Number.isFinite(from.current) ? from.current : 0;
    from.current = target;
    if (
      !Number.isFinite(target) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setShown(target);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - (1 - t) ** 3;
      setShown(start + (target - start) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return Number.isFinite(shown)
    ? formatFigure(shown.toFixed(decimals))
    : String(shown);
}
