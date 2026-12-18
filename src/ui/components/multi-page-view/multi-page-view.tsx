import clsx from "clsx";
import {
  Children,
  forwardRef,
  ReactNode,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";

import styles from "./multi-page-view.module.css";

// Steps shown one at a time. Only the current step is mounted (some steps act
// as soon as they appear); it slides in from the side it comes from.
export const MultiPageView = forwardRef(function MultiPageView(
  {
    children,
    onChange,
  }: { children: ReactNode; onChange?: (value: number) => void },
  ref,
) {
  const [active, setActive] = useState<number>(0);
  // Read outside state updaters, so onChange never updates the parent while
  // this component renders.
  const current = useRef(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const pages = useMemo(() => Children.toArray(children), [children]);

  const next = useCallback(
    (page: number = 1) => {
      const value = Math.min(current.current + page, pages.length - 1);
      current.current = value;
      setDirection("next");
      setActive(value);
      if (onChange) onChange(value);
    },
    [onChange, pages.length],
  );

  const back = useCallback(
    (page: number = 1) => {
      const value = Math.max(current.current - page, 0);
      current.current = value;
      setDirection("back");
      setActive(value);
      if (onChange) onChange(value);
    },
    [onChange],
  );

  useImperativeHandle(ref, () => ({
    back,
    next,
  }));

  return (
    // The padding (taken back by the negative margin) leaves room for 3 px
    // focus rings with a 3 px offset.
    <div className={styles.container}>
      <div
        key={active}
        className={clsx(styles.slide, {
          [styles.fromRight]: direction === "next",
          [styles.fromLeft]: direction === "back",
        })}
      >
        {pages[active]}
      </div>
    </div>
  );
});
