import { styled, Switch as MuiSwitch, SwitchProps } from "@mui/material";
import { ReactNode } from "react";

// Website switch (ADR 0003): a 48×28 track with a 3:1 control boundary, the
// action pair when on, a focus ring, and a 44 px tall hit area.
const CustomSwitch = styled((props: SwitchProps) => (
  <MuiSwitch disableRipple {...props} />
))(() => ({
  width: 48,
  height: 28,
  padding: 0,
  display: "flex",
  overflow: "visible",
  // A 20 px thumb in a 28 px track with a 1 px border: 4 px on every side.
  "& .MuiSwitch-switchBase": {
    padding: 4,
    color: "var(--color-control-line)",
    transition: "transform 160ms var(--ease-standard)",
    "&.Mui-checked": {
      transform: "translateX(20px)",
      color: "var(--color-action-text)",
      "& + .MuiSwitch-track": {
        opacity: 1,
        backgroundColor: "var(--color-action)",
        borderColor: "var(--color-action)",
      },
    },
    "&.Mui-focusVisible + .MuiSwitch-track": {
      outline: "3px solid var(--color-focus)",
      outlineOffset: 3,
    },
    "&.Mui-disabled + .MuiSwitch-track": {
      opacity: 0.5,
    },
  },
  "& .MuiSwitch-input": {
    top: -8,
    height: 44,
  },
  "& .MuiSwitch-thumb": {
    width: 20,
    height: 20,
    boxShadow: "none",
  },
  "& .MuiSwitch-track": {
    borderRadius: 999,
    opacity: 1,
    border: "1px solid var(--color-control-line)",
    backgroundColor: "var(--color-layer)",
    boxSizing: "border-box",
    transition: "background-color 160ms var(--ease-standard)",
  },
  "@media (prefers-reduced-motion: reduce)": {
    "& .MuiSwitch-switchBase, & .MuiSwitch-track": {
      transition: "none",
    },
  },
}));

export function Switch(props: SwitchProps): ReactNode {
  return <CustomSwitch {...props} />;
}
