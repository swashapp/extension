import {
  Button as MuiButton,
  ButtonProps,
  CircularProgress,
  styled,
} from "@mui/material";
import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Link, LinkProps } from "@/ui/components/link/link";

import styles from "./button.module.css";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "transparent"
  | "disabled";

interface StyledButtonProps {
  variantStyle: ButtonVariant;
}

// Website button roles (ADR 0003): one primary action, secondary actions on
// the surface with a control boundary, and a readable disabled state.
const base = {
  minHeight: 48,
  padding: "0 24px",
  gap: 8,
  borderRadius: 999,
  border: "1px solid transparent",
  boxShadow: "none",
  textTransform: "none" as const,
  transition:
    "background-color 160ms var(--ease-standard), color 160ms var(--ease-standard), border-color 160ms var(--ease-standard), transform 160ms var(--ease-standard), box-shadow 160ms var(--ease-standard)",
  // Hover lifts the button a little; pressing pushes it back in.
  "&:hover:not(.Mui-disabled)": {
    transform: "translateY(-1px)",
    boxShadow: "0 6px 14px var(--color-ink-a12)",
  },
  "&:active:not(.Mui-disabled)": {
    transform: "translateY(0) scale(0.97)",
    boxShadow: "none",
    transitionDuration: "80ms",
  },
  "& p": {
    fontSize: "1rem",
    fontWeight: 600,
    lineHeight: 1.25,
    color: "inherit",
  },
  "&:focus-visible": {
    outline: "3px solid var(--color-focus)",
    outlineOffset: 3,
  },
  "& .MuiButton-startIcon, & .MuiButton-endIcon": {
    margin: 0,
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    "&:hover:not(.Mui-disabled), &:active:not(.Mui-disabled)": {
      transform: "none",
    },
  },
};

const secondary = {
  background: "var(--color-surface)",
  color: "var(--color-ink)",
  borderColor: "var(--color-control-line)",
  "&:hover": {
    background: "var(--color-layer)",
    color: "var(--color-ink)",
    borderColor: "var(--color-control-line)",
  },
};

const StyledButton = styled(MuiButton, {
  shouldForwardProp: (prop) => prop !== "variantStyle",
})<StyledButtonProps>(({ variantStyle }) => {
  let variantStyles = {};

  switch (variantStyle) {
    case "primary":
      variantStyles = {
        background: "var(--color-action)",
        color: "var(--color-action-text)",
        "&:hover": {
          background: "var(--color-action-hover)",
          color: "var(--color-action-text)",
        },
      };
      break;
    case "secondary":
    case "tertiary":
      variantStyles = secondary;
      break;
    case "transparent":
      variantStyles = {
        background: "transparent",
        color: "var(--color-ink)",
        textDecoration: "underline",
        textUnderlineOffset: "0.2em",
        "&:hover": {
          background: "var(--color-layer)",
          color: "var(--color-ink)",
          textDecoration: "underline",
        },
        // A text-style button gets the tint, not the lift.
        "&:hover:not(.Mui-disabled)": {
          transform: "none",
          boxShadow: "none",
        },
      };
      break;
    case "disabled":
      variantStyles = {
        "&.Mui-disabled": {
          background: "var(--color-layer)",
          color: "var(--color-muted)",
          borderColor: "var(--color-line)",
        },
      };
      break;
  }

  return { ...base, ...variantStyles };
});

function getButton(
  text: string | ReactNode,
  extraClassName: string,
  variantStyle: ButtonVariant,
  loading: boolean,
  disabled: boolean,
  onClick?: () => void,
  muiProps?: ButtonProps,
): ReactNode {
  return (
    <StyledButton
      disableRipple
      {...muiProps}
      variantStyle={variantStyle}
      className={clsx(extraClassName)}
      onClick={loading ? () => {} : onClick}
      disabled={disabled}
    >
      <div className={clsx("flex align-center", styles.text)}>
        {text ? <p className={styles.text}>{text}</p> : null}
        {loading && <CircularProgress color="inherit" size={16} />}
      </div>
    </StyledButton>
  );
}

export function Button({
  text,
  className = "normal-button",
  color = ButtonColors.PRIMARY,
  loading = false,
  loadingText = "",
  disabled = false,
  link,
  onClick,
  muiProps,
}: {
  text: string | ReactNode;
  className?: string;
  color?: "primary" | "secondary" | "tertiary" | "transparent";
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  link?: LinkProps;
  onClick?: () => void;
  muiProps?: ButtonProps;
}): ReactNode {
  const variantStyle: ButtonVariant = disabled ? "disabled" : color;
  const button = getButton(
    loading ? loadingText : text,
    className,
    variantStyle,
    loading,
    disabled,
    disabled || loading ? undefined : onClick,
    muiProps,
  );

  return link ? <Link {...link}>{button}</Link> : button;
}
