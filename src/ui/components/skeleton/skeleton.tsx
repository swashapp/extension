import clsx from "clsx";
import { CSSProperties, ReactNode } from "react";

import styles from "./skeleton.module.css";

export function Skeleton({
  className,
  ...size
}: {
  className?: string;
} & Pick<CSSProperties, "width" | "height" | "borderRadius">): ReactNode {
  return (
    <span
      className={clsx(styles.skeleton, className)}
      style={size}
      aria-hidden={true}
      data-skeleton={""}
    />
  );
}
