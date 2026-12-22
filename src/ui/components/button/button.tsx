import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Link, LinkProps } from "@/ui/components/link/link";
import { Spinner } from "@/ui/components/progress/spinner";

import styles from "./button.module.css";

export function Button({
  text,
  className = "normal-button",
  color = ButtonColors.PRIMARY,
  type = "button",
  startIcon,
  endIcon,
  loading = false,
  loadingText = "",
  disabled = false,
  link,
  onClick,
}: {
  text: string | ReactNode;
  className?: string;
  color?: "primary" | "secondary" | "tertiary" | "transparent";
  type?: "button" | "submit";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  link?: LinkProps;
  onClick?: () => void;
}): ReactNode {
  const label = loading ? loadingText : text;
  const button = (
    <button
      type={type}
      className={clsx(styles.button, styles[color], className)}
      onClick={loading ? undefined : onClick}
      disabled={disabled}
    >
      {startIcon}
      <div className={clsx("flex align-center", styles.text)}>
        {label ? <p className={styles.text}>{label}</p> : null}
        {loading && <Spinner size={16} />}
      </div>
      {endIcon}
    </button>
  );

  return link ? <Link {...link}>{button}</Link> : button;
}
