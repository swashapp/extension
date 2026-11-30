import clsx from "clsx";
import { ReactNode } from "react";
import CopyToClipboard from "react-copy-to-clipboard";

import { SystemMessage } from "@/enums/message.enum";
import { toastMessage } from "@/ui/components/toast/toast-message";
import CopyIcon from "~/images/icons/copy.svg?react";

import styles from "./copy-button.module.css";

// A 44 px icon button that copies `text` and confirms with a toast.
export function CopyButton({
  text,
  label,
  message = SystemMessage.SUCCESSFULLY_COPIED,
  className,
}: {
  text: string;
  label: string;
  message?: string;
  className?: string;
}): ReactNode {
  return (
    <CopyToClipboard text={text}>
      <button
        type={"button"}
        className={clsx(styles.copy, className)}
        aria-label={label}
        onClick={() => toastMessage("success", message)}
      >
        <CopyIcon className={styles.icon} aria-hidden={true} />
      </button>
    </CopyToClipboard>
  );
}
