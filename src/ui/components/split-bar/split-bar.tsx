import clsx from "clsx";
import { CSSProperties, ReactNode } from "react";

import styles from "./split-bar.module.css";

// One bar split in two: mint on the left, lilac on the right, with a thumb
// to drag between them (ADR 0013). Labels sit inside the bar, or below it
// on phones. `value` is the left share in percent.
export function SplitBar({
  value,
  onChange,
  step,
  lowest = 0,
  highest = 100,
  left,
  right,
  labelledBy,
  valueText,
}: {
  value: number;
  onChange: (value: number) => void;
  step: number;
  lowest?: number;
  highest?: number;
  left: ReactNode;
  right: ReactNode;
  labelledBy: string;
  valueText: (value: number) => string;
}): ReactNode {
  return (
    <div className={styles.bar}>
      <div
        className={styles.slider}
        style={{ "--share": `${value}%` } as CSSProperties}
      >
        <input
          type={"range"}
          className={clsx("cover-input", styles.input)}
          min={0}
          max={100}
          step={step}
          value={value}
          onChange={(event) =>
            onChange(
              Math.min(highest, Math.max(lowest, Number(event.target.value))),
            )
          }
          aria-labelledby={labelledBy}
          aria-valuetext={valueText(value)}
        />
        <span className={styles.track} aria-hidden={true} />
        <span className={styles.thumb} aria-hidden={true} />
      </div>
      <span className={clsx(styles.label, styles.left)} aria-hidden={true}>
        {left}
      </span>
      <span className={clsx(styles.label, styles.right)} aria-hidden={true}>
        {right}
      </span>
    </div>
  );
}
