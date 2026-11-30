import { InputBase as MuiInputBase, InputBaseProps } from "@mui/material";
import { styled } from "@mui/material/styles";
import { ReactNode, useEffect, useRef } from "react";

// One field style for both themes (ADR 0003): a 3:1 control boundary, a
// focus ring, and readable disabled and error states.
const StyledInput = styled(MuiInputBase)(() => ({
  width: "100%",
  // Fields do not grow with the window.
  maxWidth: "32rem",
  minHeight: 48,
  borderRadius: 999,
  border: "1px solid var(--color-control-line)",
  backgroundColor: "var(--color-surface)",
  color: "var(--color-ink)",
  transition: "border-color 160ms var(--ease-standard)",
  "&:hover": {
    borderColor: "var(--color-ink)",
  },
  "&.Mui-focused": {
    outline: "3px solid var(--color-focus)",
    outlineOffset: 3,
  },
  "&.Mui-disabled": {
    backgroundColor: "var(--color-layer)",
    borderColor: "var(--color-line)",
  },
  "&.Mui-error": {
    borderColor: "var(--color-danger-ink)",
  },
  "& .MuiInputBase-input": {
    height: "1.5rem",
    position: "relative",
    padding: "11px 20px",
    fontSize: "1rem",
    fontFamily: "var(--font-body-name)",
    fontStyle: "normal",
  },
  // The end adornment sits over the field, so text stops before it.
  "&.MuiInputBase-adornedEnd .MuiInputBase-input": {
    paddingRight: "4.5rem",
    textOverflow: "ellipsis",
  },
  "& .MuiInputBase-input::placeholder": {
    color: "var(--color-muted)",
    opacity: 1,
  },
  "& .MuiInputBase-input:disabled": {
    color: "var(--color-ink)",
    WebkitTextFillColor: "var(--color-ink) !important",
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
}));

export function InputBase(
  props: InputBaseProps & { errorMessage?: string },
): ReactNode {
  const { autoFocus, ...restProps } = props;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  return (
    <div className={"flex col gap8"}>
      <StyledInput {...restProps} inputRef={inputRef} />
      {props.error ? (
        <p className="small" style={{ color: "var(--color-danger-ink)" }}>
          {props.errorMessage ?? (
            <>
              <span className="small" style={{ textTransform: "capitalize" }}>
                {props.name}
              </span>{" "}
              is invalid
            </>
          )}
        </p>
      ) : null}
    </div>
  );
}
