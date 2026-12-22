import { ReactNode, useEffect, useId, useRef } from "react";
import ReactPhoneInput, { PhoneInputProps } from "react-phone-input-2";

import { Label } from "@/ui/components/label/label";

import "react-phone-input-2/lib/material.css";
import "./react-tel-input.css";

export function PhoneInput(
  props: PhoneInputProps & { label?: string; endAdornment?: ReactNode },
) {
  const id = useId();

  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <Label
      id={id}
      shrink={!!props.placeholder || undefined}
      text={props.label || ""}
    >
      <div className={"flex align-center relative"}>
        <ReactPhoneInput
          enableSearch
          defaultMask="(...)-...-...."
          enableLongNumbers={12}
          inputProps={{ maxLength: 20, ref, id }}
          dropdownStyle={{ zIndex: 1000 }}
          {...props}
        />
        {props.endAdornment ?? null}
      </div>
    </Label>
  );
}
