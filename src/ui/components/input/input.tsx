import clsx from "clsx";
import { ReactNode, useId } from "react";

import { Label } from "@/ui/components/label/label";

import { InputBase, InputBaseProps } from "./input-base";

export function Input(props: InputBaseProps & { label?: string }): ReactNode {
  const autoId = useId();
  const id = props.id ?? autoId;
  return (
    <Label
      id={id}
      shrink={!!props.placeholder || undefined}
      text={props.label || ""}
    >
      <InputBase
        className={clsx("input", props.className)}
        id={id}
        inputProps={{
          className: clsx({ "input-ellipsis": props.endAdornment }),
          style: props.label ? {} : { paddingTop: 32, paddingBottom: 32 },
        }}
        {...props}
      />
    </Label>
  );
}
