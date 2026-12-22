import clsx from "clsx";
import { ChangeEvent, ReactNode, useId } from "react";

import styles from "./checkbox.module.css";

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  label: ReactNode;
}): ReactNode {
  const id = useId();

  return (
    <div className={"flex align-center pointer gap12"}>
      <span className={"relative flex"}>
        <input
          type={"checkbox"}
          id={id}
          className={"cover-input"}
          checked={checked}
          onChange={onChange}
        />
        <span
          className={clsx(styles.icon, { [styles.checkedIcon]: checked })}
          aria-hidden={true}
        />
      </span>
      <label
        htmlFor={id}
        className={clsx("flex align-center pointer", styles.label)}
      >
        {label}
      </label>
    </div>
  );
}
