import clsx from "clsx";
import { ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ClosablePanel } from "@/ui/components/closable-panel/closable-panel";

import styles from "./popup.module.css";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), [tabindex="0"]';

export interface PopupProps {
  content: ReactNode | null;
  size?: "custom" | "small" | "large";
  paperClassName?: string;
  closable: boolean;
  closeOnBackDropClick?: boolean;
  id?: string;
  // The id of the heading that names the dialog.
  labelledBy?: string;
}

let _item: PopupProps = { content: null, closable: false };
let _callback: () => void = () => undefined;

export function showPopup(props: PopupProps): void {
  _item = props;
  _callback();
}

export function closePopup(): void {
  _item = { content: null, closable: false };
  _callback();
}

// Not a <dialog>: its top layer would cover the toasts, which must stay
// readable and closable above an open dialog.
function Modal({
  content,
  size = "custom",
  paperClassName,
  closable,
  closeOnBackDropClick,
  id,
  labelledBy,
}: PopupProps) {
  const paper = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  // Read while rendering, before a field inside takes the focus.
  const [opener] = useState(() => document.activeElement);

  // The focus stays inside while the dialog is open, also when a step removes
  // the focused control, and then returns to where it was.
  useEffect(() => {
    const dialog = paper.current;
    if (!dialog) return;
    const contain = () => {
      if (!dialog.contains(document.activeElement))
        dialog.focus({ preventScroll: true });
    };
    contain();
    document.addEventListener("focusin", contain);
    const observer = new MutationObserver(contain);
    observer.observe(dialog, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("focusin", contain);
      observer.disconnect();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [opener]);

  // The page behind does not scroll; padding stands in for its scrollbar.
  useEffect(() => {
    const { style } = document.body;
    const { overflow, paddingRight } = style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = "hidden";
    if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
    return () => {
      style.overflow = overflow;
      style.paddingRight = paddingRight;
    };
  }, []);

  return createPortal(
    <div
      id={id}
      role={"presentation"}
      className={styles.backdrop}
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (
          closeOnBackDropClick &&
          pressedBackdrop.current &&
          event.target === event.currentTarget
        )
          closePopup();
      }}
      onKeyDown={(event) => {
        // Escape closes any dialog the reader may dismiss.
        if (event.key !== "Escape" || !(closable || closeOnBackDropClick))
          return;
        event.stopPropagation();
        closePopup();
      }}
    >
      {/* Tabbing past either end comes round to the other. */}
      <span
        tabIndex={0}
        onFocus={() =>
          Array.from(
            paper.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
          )
            .filter((element) => element.getClientRects().length)
            .pop()
            ?.focus()
        }
      />
      <div
        ref={paper}
        role={"dialog"}
        aria-modal={true}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={clsx(
          "dialog-paper",
          styles.paper,
          styles[size],
          paperClassName,
        )}
      >
        <div className={"flex col gap12"}>{content || null}</div>
      </div>
      <span tabIndex={0} />
    </div>,
    document.body,
  );
}

export function Popup(): ReactNode {
  const [values, setValues] = useState<PopupProps>(_item);

  useEffect(() => {
    _callback = () => {
      setValues(_item);
    };
  }, []);

  return values.content ? (
    <Modal
      content={
        values.closable ? (
          <ClosablePanel onClose={() => closePopup()}>
            {values.content}
          </ClosablePanel>
        ) : (
          values.content
        )
      }
      size={values.size}
      closable={values.closable}
      labelledBy={values.labelledBy}
      paperClassName={values.paperClassName}
      closeOnBackDropClick={values.closeOnBackDropClick}
      id={values.id}
    />
  ) : null;
}
