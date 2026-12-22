import clsx from "clsx";
import { ComponentPropsWithoutRef, ReactNode, useEffect, useRef } from "react";

import styles from "./input-base.module.css";

type FieldProps = ComponentPropsWithoutRef<"input">;

export type InputBaseProps = FieldProps & {
  error?: boolean;
  errorMessage?: string;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
  // More attributes for the <input>; `className` styles the box around it.
  inputProps?: FieldProps;
};

export function InputBase({
  autoFocus,
  className,
  error,
  errorMessage,
  startAdornment,
  endAdornment,
  inputProps,
  ...field
}: InputBaseProps): ReactNode {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  return (
    <div className={"flex col gap8"}>
      <div
        className={clsx(
          "field-box",
          styles.box,
          { [styles.error]: error, [styles.adorned]: endAdornment },
          className,
        )}
      >
        {startAdornment}
        <input
          type={"text"}
          aria-invalid={!!error}
          {...field}
          {...inputProps}
          ref={inputRef}
        />
        {endAdornment}
      </div>
      {error ? (
        <p className="small" style={{ color: "var(--color-danger-ink)" }}>
          {errorMessage ?? (
            <>
              <span className="small" style={{ textTransform: "capitalize" }}>
                {field.name}
              </span>{" "}
              is invalid
            </>
          )}
        </p>
      ) : null}
    </div>
  );
}
