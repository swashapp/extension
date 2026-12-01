import clsx from "clsx";
import { useCallback, useState, useMemo, ReactNode } from "react";

import { Input } from "@/ui/components/input/input";

import styles from "./text-list-management.module.css";

// A field with an Add pill inside it, and the list as removable chips
// (ADR 0017). `kind` picks the icon, the hint and the count's noun.
export function TextListManagement({
  placeholder,
  items,
  onAdd,
  onRemove,
  transformer,
  validator,
  kind = "site",
}: {
  placeholder: string;
  items: string[];
  onAdd: (data: string) => void;
  onRemove: (data: string) => void;
  transformer?: (data: string) => string;
  validator?: (data: string) => boolean;
  kind?: "site" | "word";
}): ReactNode {
  const [input, setInput] = useState<string>("");

  const problem = useMemo(() => {
    if (!input) return "";
    const value = transformer ? transformer(input) : input;
    if (items.includes(value)) return "Already in the list.";
    if (validator && !validator(input))
      return "Enter a site address, like example.com.";
    return "";
  }, [input, items, transformer, validator]);

  const allowAdd = !!input && !problem;

  const add = useCallback(() => {
    if (allowAdd) {
      onAdd(transformer ? transformer(input) : input);
      setInput("");
    }
  }, [allowAdd, input, onAdd, transformer]);

  const noun = items.length === 1 ? kind : `${kind}s`;
  // Sites are stored as full URLs; the chip shows only the address.
  const shown = (item: string) =>
    kind === "site"
      ? item.replace(/^https?:\/\//, "").replace(/\/$/, "")
      : item;

  return (
    <div className={styles.container}>
      <div className={styles.field}>
        <Input
          label={placeholder}
          name={"input"}
          value={input}
          error={!!problem}
          onChange={(e) => setInput(e.target.value)}
          onKeyUp={(e) => {
            if (e.key === "Enter") add();
          }}
          startAdornment={
            <span className={styles.lead} aria-hidden={true}>
              {kind === "site" ? (
                <svg viewBox={"0 0 24 24"}>
                  <circle cx={12} cy={12} r={9} />
                  <path
                    d={"M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21"}
                  />
                  <path d={"M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9"} />
                </svg>
              ) : (
                <svg viewBox={"0 0 24 24"}>
                  <path
                    d={"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"}
                  />
                  <circle cx={12} cy={12} r={3} />
                  <path d={"M4 4l16 16"} />
                </svg>
              )}
            </span>
          }
          endAdornment={
            <button
              type={"button"}
              className={styles.add}
              disabled={!allowAdd}
              onClick={add}
            >
              <svg viewBox={"0 0 24 24"} aria-hidden={true}>
                <path d={"M12 5v14M5 12h14"} />
              </svg>
              Add
            </button>
          }
        />
        <p
          className={clsx(styles.hint, { [styles.problem]: problem })}
          aria-live={"polite"}
        >
          {problem ||
            (kind === "site"
              ? "Press Enter or Add. Example: example.com"
              : "Press Enter or Add.")}
        </p>
      </div>
      {items.length > 0 ? (
        <div className={styles.list}>
          <p className={styles.count}>
            {items.length} {noun}
          </p>
          <ul className={styles.chips}>
            {items.map((item: string) => (
              <li key={item} className={styles.chip}>
                <span className={styles.name}>{shown(item)}</span>
                <button
                  type={"button"}
                  className={styles.remove}
                  aria-label={`Remove ${shown(item)}`}
                  onClick={() => onRemove(item)}
                >
                  <svg viewBox={"0 0 24 24"} aria-hidden={true}>
                    <path d={"M6 6l12 12M18 6L6 18"} />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
