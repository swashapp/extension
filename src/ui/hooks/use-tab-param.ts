import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Keeps the open tab in the address as `?tab=<slug>`, so reload, Back and
// links keep it. The first tab has no parameter.
export function useTabParam(
  slugs: readonly string[],
): [number, (index: number) => void] {
  const [params, setParams] = useSearchParams();
  const index = Math.max(0, slugs.indexOf(params.get("tab") ?? ""));

  const setIndex = useCallback(
    (next: number) => {
      setParams((prev) => {
        const updated = new URLSearchParams(prev);
        if (next === 0) updated.delete("tab");
        else updated.set("tab", slugs[next]);
        return updated;
      });
    },
    [setParams, slugs],
  );

  return [index, setIndex];
}
