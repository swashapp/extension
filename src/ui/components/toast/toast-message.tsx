import clsx from "clsx";
import { useSyncExternalStore } from "react";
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

// How many times each message on screen, or waiting its turn, has been
// raised. A repeat bumps the count on the first toast instead of adding
// another one, so a burst of the same failure shows once with a badge.
const counts = new Map<string, number>();
const watchers = new Set<() => void>();
const notify = () => watchers.forEach((watch) => watch());
const watch = (watcher: () => void) => {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
};
toast.onChange((item) => {
  if (item.status === "removed" && counts.delete(String(item.id))) notify();
});

function Message({
  id,
  type,
  content,
}: {
  id: string;
  type: keyof typeof Messages;
  content: string;
}) {
  const count = useSyncExternalStore(watch, () => counts.get(id) ?? 1);
  return (
    <div className={styles.message}>
      <span
        className={clsx(styles.icon, Messages[type].tone)}
        aria-hidden={true}
      >
        <svg viewBox={"0 0 24 24"}>{Messages[type].icon}</svg>
      </span>
      <span className={"flex col gap4"}>
        <span className={styles.head}>
          <span className={styles.title}>{Messages[type].title}</span>
          {count > 1 ? (
            <span
              className={clsx(styles.count, Messages[type].tone)}
              aria-label={`${count} times`}
            >
              ×{count}
            </span>
          ) : null}
        </span>
        <span className={styles.text}>{content}</span>
      </span>
    </div>
  );
}

export function toastMessage(type: keyof typeof Messages, content: string) {
  const errors = content.split("\n");

  errors.forEach((error, index) => {
    const id = `${type}:${error}`;
    const count = counts.get(id);
    if (count) {
      counts.set(id, count + 1);
      notify();
      return;
    }
    counts.set(id, 1);
    toast(
      <Message
        id={id}
        type={type}
        content={index === 0 ? formatSentences(error) : error}
      />,
      {
        toastId: id,
        type,
        role: type === "error" ? "alert" : "status",
        progressClassName: Messages[type].progress,
      },
    );
  });
}
