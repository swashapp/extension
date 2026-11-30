import { MouseEvent, useEffect } from "react";
import { ToastContainer as TContainer } from "react-toastify";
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

export function ToastContainer() {
  useEffect(() => {
    injectStyle();
  }, []);

  return (
    <TContainer
      className={styles.stack}
      toastClassName={styles.container}
      bodyClassName={styles.body}
      position={"top-right"}
      autoClose={10000}
      closeButton={CloseButton}
      icon={false}
      pauseOnHover
    />
  );
}
