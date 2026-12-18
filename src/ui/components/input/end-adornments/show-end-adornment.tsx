import { ReactNode } from "react";

import { EndAdornment } from "@/ui/components/input/end-adornments/end-adornment";
import DisplayIcon from "~/images/icons/display.svg?react";
import HideIcon from "~/images/icons/hide.svg?react";

import styles from "./end-adornment.module.css";

export function ShowEndAdornment({
  show,
  onClick,
}: {
  show: boolean;
  onClick: () => void;
}): ReactNode {
  return (
    <EndAdornment>
      <button
        type={"button"}
        className={styles.action}
        aria-label={"Show password"}
        aria-pressed={show}
        onClick={onClick}
      >
        {show ? (
          <HideIcon aria-hidden={true} />
        ) : (
          <DisplayIcon aria-hidden={true} />
        )}
      </button>
    </EndAdornment>
  );
}
