import clsx from "clsx";
import { toast } from "react-toastify";

import { formatSentences } from "@/utils/string.util";

import styles from "./toast-message.module.css";

// Toast cards (ADR 0012): a coloured icon tile, a short title and the message.
const Messages = {
  success: {
    title: "Done",
    tone: styles.success,
    progress: styles.progressSuccess,
    icon: <path d={"M5 12.5l4.5 4.5L19 7.5"} />,
  },
  error: {
    title: "Something went wrong",
    tone: styles.error,
    progress: styles.progressError,
    icon: <path d={"M7 7l10 10M17 7L7 17"} />,
  },
};

function Message({
  type,
  content,
}: {
  type: keyof typeof Messages;
  content: string;
}) {
  return (
    <div className={styles.message}>
      <span
        className={clsx(styles.icon, Messages[type].tone)}
        aria-hidden={true}
      >
        <svg viewBox={"0 0 24 24"}>{Messages[type].icon}</svg>
      </span>
      <span className={"flex col gap4"}>
        <span className={styles.title}>{Messages[type].title}</span>
        <span className={styles.text}>{content}</span>
      </span>
    </div>
  );
}

export function toastMessage(type: keyof typeof Messages, content: string) {
  const errors = content.split("\n");

  errors.forEach((error, index) => {
    toast(
      <Message
        type={type}
        content={index === 0 ? formatSentences(error) : error}
      />,
      {
        type,
        role: type === "error" ? "alert" : "status",
        progressClassName: Messages[type].progress,
      },
    );
  });
}
