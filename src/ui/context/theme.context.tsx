import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from "react";

interface ThemeContextType {
  theme: "light" | "dark";
  toggleTheme: (origin?: Element) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // theme-init.js has already set the theme in <head>; start from it so the
  // first render matches the first paint.
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light",
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Another open page (dashboard, popup or new tab) changed the theme.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "theme") return;
      setTheme(event.newValue === "dark" ? "dark" : "light");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // The new theme opens as a circle from the button (ADR 0042, common.css)
  // where the browser supports view transitions and motion is not reduced;
  // elsewhere it switches at once.
  const toggleTheme = (origin?: Element) => {
    const newTheme: "light" | "dark" = theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", newTheme);
    const root = document.documentElement;
    const apply = () => {
      root.setAttribute("data-theme", newTheme);
      setTheme(newTheme);
    };
    const doc = document as Document & {
      startViewTransition?: (update: () => void) => {
        finished: Promise<void>;
      };
    };
    if (
      !doc.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return apply();
    if (origin) {
      const box = origin.getBoundingClientRect();
      root.style.setProperty("--reveal-x", `${box.left + box.width / 2}px`);
      root.style.setProperty("--reveal-y", `${box.top + box.height / 2}px`);
    }
    root.setAttribute("data-theme-reveal", "");
    doc
      .startViewTransition(apply)
      .finished.finally(() => root.removeAttribute("data-theme-reveal"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
