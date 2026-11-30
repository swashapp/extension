import clsx from "clsx";
import { ReactNode, SyntheticEvent } from "react";

import BackIcon from "~/images/icons/arrow-2.svg?react";

import styles from "./back.module.css";

export function BackButton({
  text,
  onClick,
}: {
  text?: string;
  onClick: (e: SyntheticEvent) => void;
}): ReactNode {
  return (
    <button
      type={"button"}
      className={clsx("flex align-center gap8", styles.container)}
      onClick={onClick}
    >
      <BackIcon className={clsx("rotate270", styles.icon)} aria-hidden={true} />
      {text ? <span className={"bold"}>{text}</span> : null}
    </button>
  );
}
