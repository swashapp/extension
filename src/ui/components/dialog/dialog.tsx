import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Button } from "@/ui/components/button/button";
import { closePopup, showPopup } from "@/ui/components/popup/popup";

import styles from "./dialog.module.css";

// Opens a dismissible dialog. `labelledBy` is the id of the dialog's heading.
export function openDialog(content: ReactNode, labelledBy?: string) {
  showPopup({
    closable: false,
    closeOnBackDropClick: true,
    size: "custom",
    labelledBy,
    content,
  });
}

// The body of a dialog: a readable width and the standard gap.
export function DialogBody({
  wide,
  children,
}: {
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={clsx("flex col gap24", styles.body, { [styles.wide]: wide })}
    >
      {children}
    </div>
  );
}

// The actions of a dialog, always ending with Close.
export function DialogFooter({ children }: { children?: ReactNode }) {
  return (
    <div className={clsx("flex wrap gap12", styles.footer)}>
      {children}
      <Button
        text={"Close"}
        color={ButtonColors.SECONDARY}
        onClick={() => closePopup()}
      />
    </div>
  );
}
