import { useLayoutEffect, useRef } from "react";

// Places a lit pill under the child marked `aria-current` by setting
// --ind-x, --ind-y, --ind-w and --ind-h on the container; CSS draws it and
// slides it when `key` changes. `data-ready` turns the slide on only after
// the first placement, so the pill does not fly in on load.
export function useSlidingIndicator<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const place = () => {
      const active = element.querySelector<HTMLElement>(
        ":scope > [aria-current]",
      );
      element.style.setProperty("--ind-o", active ? "1" : "0");
      if (!active) return;
      element.style.setProperty("--ind-x", `${active.offsetLeft}px`);
      element.style.setProperty("--ind-y", `${active.offsetTop}px`);
      element.style.setProperty("--ind-w", `${active.offsetWidth}px`);
      element.style.setProperty("--ind-h", `${active.offsetHeight}px`);
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    Array.from(element.children).forEach((child) => observer.observe(child));
    const frame = requestAnimationFrame(() => {
      element.dataset.ready = "true";
    });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [key]);

  return ref;
}
