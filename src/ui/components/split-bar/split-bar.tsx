import { Slider, styled } from "@mui/material";
import clsx from "clsx";
import { ReactNode } from "react";

import styles from "./split-bar.module.css";

// One bar split in two: mint on the left, lilac on the right, with a thumb
// to drag between them (ADR 0013). Labels sit inside the bar, or below it
// on phones. `value` is the left share in percent.
const Bar = styled(Slider)(() => ({
  height: 56,
  padding: "0 !important",
  borderRadius: 999,
  "& .MuiSlider-rail": {
    backgroundColor: "var(--color-object-1)",
    opacity: 1,
    borderRadius: 999,
  },
  "& .MuiSlider-track": {
    border: 0,
    backgroundColor: "var(--color-mint)",
    borderRadius: "999px 0 0 999px",
    transition: "width 180ms var(--ease-standard)",
  },
  "& .MuiSlider-thumb": {
    width: 40,
    height: 40,
    backgroundColor: "var(--color-white)",
    border: "2px solid var(--color-jet-black)",
    boxShadow: "0 4px 12px var(--color-ink-a20)",
    zIndex: 2,
    transition:
      "left 180ms var(--ease-standard), box-shadow var(--hover) var(--ease-standard)",
    "&::before": { boxShadow: "none" },
    "&:hover, &.Mui-active": {
      boxShadow: "0 0 0 8px rgba(20, 20, 20, 0.12)",
    },
    "&.Mui-focusVisible": {
      boxShadow: "none",
      outline: "3px solid var(--color-focus)",
      outlineOffset: 3,
    },
  },
  // Dragging follows the pointer without lag.
  "&:has(.Mui-active) .MuiSlider-track, & .MuiSlider-thumb.Mui-active": {
    transition: "none",
  },
  "@media (prefers-reduced-motion: reduce)": {
    "& .MuiSlider-track, & .MuiSlider-thumb": { transition: "none" },
  },
}));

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
      <Bar
        value={value}
        onChange={(_, next) => {
          const v = Array.isArray(next) ? next[0] : next;
          onChange(Math.min(highest, Math.max(lowest, v)));
        }}
        step={step}
        min={0}
        max={100}
        slotProps={{ input: { "aria-labelledby": labelledBy } }}
        getAriaValueText={valueText}
      />
      <span className={clsx(styles.label, styles.left)} aria-hidden={true}>
        {left}
      </span>
      <span className={clsx(styles.label, styles.right)} aria-hidden={true}>
        {right}
      </span>
    </div>
  );
}
