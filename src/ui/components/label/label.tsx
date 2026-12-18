import { FormControl } from "@mui/material";
import { ReactNode } from "react";
import { PropsWithChildren } from "react";

import styles from "./label.module.css";

// The visible label of a field. Pass the field's `id`; the label gets
// `${id}-label` so components that are not inputs can use aria-labelledby.
export function Label(
  props: PropsWithChildren<{
    id: string;
    children: ReactNode;
    text: string;
    shrink?: boolean | undefined;
  }>,
): ReactNode {
  return (
    <FormControl className={styles.container}>
      <div className={"flex col gap4"}>
        {props.text ? (
          <label
            id={`${props.id}-label`}
            htmlFor={props.id}
            className={styles.text}
          >
            {props.text}
          </label>
        ) : null}
        {props.children}
      </div>
    </FormControl>
  );
}
