import { ReactNode } from "react";

import { EndAdornment } from "@/ui/components/input/end-adornments/end-adornment";
import TriangleIcon from "~/images/icons/triangle.svg?react";

import styles from "./end-adornment.module.css";

// Pointer shortcuts; keyboard users change the value with ArrowUp and
// ArrowDown in the field, so these stay out of the tab order.
export function NumericEndAdornment({
  onSpinUp,
  onSpinDown,
}: {
  onSpinUp: () => void;
  onSpinDown: () => void;
}): ReactNode {
  return (
    <EndAdornment>
      <div className={styles.spin}>
        <button
          type={"button"}
          tabIndex={-1}
          className={styles.action}
          aria-label={"Increase"}
          onClick={onSpinUp}
        >
          <TriangleIcon width={12} height={8} aria-hidden={true} />
        </button>
        <button
          type={"button"}
          tabIndex={-1}
          className={styles.action}
          aria-label={"Decrease"}
          onClick={onSpinDown}
        >
          <TriangleIcon
            width={12}
            height={8}
            className={"rotate180"}
            aria-hidden={true}
          />
        </button>
      </div>
    </EndAdornment>
  );
}
