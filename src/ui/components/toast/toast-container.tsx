import { MouseEvent, useCallback, useEffect, useRef } from "react";
import {
  cssTransition,
  Id,
  ToastContainer as TContainer,
  toast,
} from "react-toastify";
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

// A quick slide and fade instead of the default bounce. The transition plays
// a toast's timer when it has entered, so the order is set again after it.
const Quick = cssTransition({
  enter: styles.enter,
  exit: styles.exit,
});

// Toasts stack into one deck, newest in front (ADR 0021). Only the front
// toast runs its
// timer; the ones behind it wait their turn. Timers keep running when the
// window loses focus.
export function ToastContainer() {
  const ids = useRef<Id[]>([]);
  const deck = useRef<HTMLDivElement>(null);

  // While collapsed, the toasts behind take the front toast's height, so a
  // taller one never sticks out below it (the library offsets them by a
  // share of their own height).
  useEffect(() => {
    const element = deck.current;
    if (!element) return;
    const update = () => {
      const toasts = element.querySelectorAll<HTMLElement>(
        '.Toastify__toast[data-in="true"]',
      );
      const front = toasts[toasts.length - 1];
      if (front)
        element.style.setProperty("--front-h", `${front.offsetHeight}px`);
    };
    const observer = new MutationObserver(update);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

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
      [0, 300, 1000].forEach((delay) => setTimeout(runTopOnly, delay));
    });
  }, [runTopOnly]);

  return (
    // Hovering the deck pauses every toast; leaving it plays them all, so
    // set the order back afterwards.
    <div ref={deck} onMouseLeave={() => setTimeout(runTopOnly, 50)}>
      <TContainer
        className={styles.stack}
        toastClassName={styles.container}
        bodyClassName={styles.body}
        position={"top-right"}
        autoClose={10000}
        closeButton={CloseButton}
        icon={false}
        transition={Quick}
        // Stacked mode puts the newest toast in front; newestOnTop would
        // reverse that and leave the running toast hidden behind.
        stacked
        // At most three at a time; more wait their turn.
        limit={3}
        pauseOnHover
        pauseOnFocusLoss={false}
      />
    </div>
  );
}
