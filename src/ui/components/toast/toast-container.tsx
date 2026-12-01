import { MouseEvent, useCallback, useEffect, useRef } from "react";
import { Id, ToastContainer as TContainer, toast } from "react-toastify";
import { injectStyle } from "react-toastify/dist/inject-style";

import styles from "./toast-container.module.css";

function CloseButton({
  closeToast,
}: {
  closeToast: (e: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <button
      type={"button"}
      className={styles.close}
      aria-label={"Close"}
      onClick={closeToast}
    >
      <svg viewBox={"0 0 24 24"} aria-hidden={true}>
        <path d={"M7 7l10 10M17 7L7 17"} />
      </svg>
    </button>
  );
}

// Toasts stack into one deck (ADR 0021). Only the toast on top runs its
// timer; the ones under it wait their turn. Timers keep running when the
// window loses focus.
export function ToastContainer() {
  const ids = useRef<Id[]>([]);

  const runTopOnly = useCallback(() => {
    const top = ids.current[ids.current.length - 1];
    ids.current.forEach((id) =>
      id === top ? toast.play({ id }) : toast.pause({ id }),
    );
  }, []);

  useEffect(() => {
    injectStyle();
    return toast.onChange((item) => {
      if (item.status === "added") ids.current.push(item.id);
      if (item.status === "removed")
        ids.current = ids.current.filter((id) => id !== item.id);
      // Once mounted, and again after the entry animation, which restarts a
      // toast's timer when it ends.
      setTimeout(runTopOnly, 0);
      setTimeout(runTopOnly, 1000);
    });
  }, [runTopOnly]);

  return (
    // Hovering the deck pauses every toast; leaving it plays them all, so
    // set the order back afterwards.
    <div onMouseLeave={() => setTimeout(runTopOnly, 50)}>
      <TContainer
        className={styles.stack}
        toastClassName={styles.container}
        bodyClassName={styles.body}
        position={"top-right"}
        autoClose={10000}
        closeButton={CloseButton}
        icon={false}
        stacked
        newestOnTop
        pauseOnHover
        pauseOnFocusLoss={false}
      />
    </div>
  );
}
