import { ReactNode } from "react";

import { EndAdornment } from "@/ui/components/input/end-adornments/end-adornment";

import styles from "./end-adornment.module.css";

export function TextEndAdornment({
  text,
  disabled,
  className,
  onClick,
}: {
  text: string;
  disabled?: boolean;
  className?: string;
  onClick: () => void;
}): ReactNode {
  return (
    <EndAdornment className={className}>
      <button
        type={"button"}
        className={styles.action}
        disabled={disabled}
        onClick={onClick}
      >
        {text}
      </button>
    </EndAdornment>
  );
}
