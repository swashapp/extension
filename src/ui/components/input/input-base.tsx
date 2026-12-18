import { InputBase as MuiInputBase, InputBaseProps } from "@mui/material";
import { styled } from "@mui/material/styles";
import { ReactNode, useEffect, useRef } from "react";

// One field style for both themes (ADR 0003): a 3:1 control boundary and
// readable disabled and error states. Hover tints the field; focus turns
// its own edge into a 2 px accent line with a soft halo (ADR 0016).
const StyledInput = styled(MuiInputBase)(() => ({
  width: "100%",
  // Fields do not grow with the window.
  maxWidth: "32rem",
  minHeight: 48,
  borderRadius: 999,
  border: "1px solid var(--color-control-line)",
  backgroundColor: "var(--color-surface)",
  color: "var(--color-ink)",
  transition:
    "border-color var(--hover) var(--ease-standard), box-shadow var(--hover) var(--ease-standard), background-color var(--hover) var(--ease-standard)",
  "&:hover:not(.Mui-disabled):not(.Mui-focused)": {
    backgroundColor: "var(--color-layer)",
  },
  "&.Mui-focused": {
    borderColor: "var(--color-focus)",
    boxShadow:
      "inset 0 0 0 1px var(--color-focus), 0 0 0 4px color-mix(in srgb, var(--color-focus) 22%, transparent)",
  },
  "&.Mui-disabled": {
    backgroundColor: "var(--color-layer)",
    borderColor: "var(--color-line)",
  },
  "&.Mui-error": {
    borderColor: "var(--color-danger-ink)",
  },
  "&.Mui-error.Mui-focused": {
    boxShadow:
      "inset 0 0 0 1px var(--color-danger-ink), 0 0 0 4px color-mix(in srgb, var(--color-danger-ink) 22%, transparent)",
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
  // `errorMessage` is ours, and MUI Select passes `notched` (meant for its
  // outlined input); neither belongs on the DOM element.
  const { autoFocus, errorMessage, ...others } = props;
  const restProps: InputBaseProps = { ...others };
  delete (restProps as { notched?: boolean }).notched;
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
          {errorMessage ?? (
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
