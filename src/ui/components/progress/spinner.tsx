import clsx from "clsx";
import { ReactNode } from "react";

import styles from "./spinner.module.css";

export function Spinner({
  size,
  className,
}: {
  size: number;
  className?: string;
}): ReactNode {
  return (
    <svg
      role={"progressbar"}
      className={clsx(styles.spinner, className)}
      viewBox={"0 0 44 44"}
      width={size}
      height={size}
    >
      <circle cx={22} cy={22} r={20} />
    </svg>
  );
}
