import { useTheme } from "@/ui/context/theme.context";
import MoonIcon from "~/images/icons/moon.svg?react";
import SunIcon from "~/images/icons/sun.svg?react";

import styles from "./dark-mode-toggle.module.css";

// The website's theme control: one button that shows the theme it switches to.
export const DarkModeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? SunIcon : MoonIcon;

  return (
    <button
      type={"button"}
      className={styles.button}
      aria-label={"Dark theme"}
      aria-pressed={isDark}
      onClick={(event) => toggleTheme(event.currentTarget)}
    >
      <Icon className={styles.icon} aria-hidden={true} />
    </button>
  );
};
