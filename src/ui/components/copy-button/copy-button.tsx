import clsx from "clsx";
import { ReactNode, useEffect, useState } from "react";
import CopyToClipboard from "react-copy-to-clipboard";

import { SystemMessage } from "@/enums/message.enum";
import { toastMessage } from "@/ui/components/toast/toast-message";
import CopyIcon from "~/images/icons/copy.svg?react";

import styles from "./copy-button.module.css";

// A 44 px icon button that copies `text`, turns into a check for a moment,
// and confirms with a toast.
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
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <CopyToClipboard text={text}>
      <button
        type={"button"}
        className={clsx(styles.copy, { [styles.copied]: copied }, className)}
        aria-label={label}
        onClick={() => {
          setCopied(true);
          toastMessage("success", message);
        }}
      >
        {copied ? (
          <svg
            className={styles.check}
            viewBox={"0 0 24 24"}
            aria-hidden={true}
          >
            <path d={"M5 12.5l4.5 4.5L19 7.5"} />
          </svg>
        ) : (
          <CopyIcon className={styles.icon} aria-hidden={true} />
        )}
      </button>
    </CopyToClipboard>
  );
}
