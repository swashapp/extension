import {
  Children,
  forwardRef,
  ReactNode,
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import SwipeableViews from "react-swipeable-views";

import styles from "./multi-page-view.module.css";

export const MultiPageView = forwardRef(function MultiPageView(
  {
    children,
    onChange,
  }: { children: ReactNode; onChange?: (value: number) => void },
  ref,
) {
  const [active, setActive] = useState<number>(0);
  const pages = useMemo(() => Children.count(children), [children]);

  const next = useCallback(
    (page: number = 1) => {
      setActive((prev) => {
        const value = Math.min(prev + page, pages - 1);
        if (onChange) onChange(value);
        return value;
      });
    },
    [onChange, pages],
  );

  const back = useCallback(
    (page: number = 1) => {
      setActive((prev) => {
        const value = Math.max(prev - page, 0);
        if (onChange) onChange(value);
        return value;
      });
    },
    [onChange],
  );

  useImperativeHandle(ref, () => ({
    back,
    next,
  }));

  return (
    // Each slide clips its content; the padding (taken back by the negative
    // margin on the container) leaves room for 3 px focus rings with a 3 px
    // offset, so they are not cut off at the edges.
    <SwipeableViews
      className={styles.container}
      index={active}
      disabled={true}
      slideStyle={{ padding: 6, boxSizing: "border-box" }}
    >
      {Children.map(children, (child, index: number) =>
        active === index ? child : <></>,
      )}
    </SwipeableViews>
  );
});
