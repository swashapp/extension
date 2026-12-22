import clsx from "clsx";
import { ReactNode } from "react";

import styles from "./end-adornment.module.css";

export function EndAdornment({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <div className={clsx("absolute", styles.container, className)}>
      {children}
    </div>
  );
}
