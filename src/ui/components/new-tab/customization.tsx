import clsx from "clsx";
import { ReactNode, useEffect, useId, useRef } from "react";

import { NewTabDateTime, NewTabSearchEngine } from "@/types/new-tab.type";
import { Button } from "@/ui/components/button/button";
import { Switch } from "@/ui/components/switch/switch";
import { NewTabColors } from "@/ui/data/new-tab-colors";
import { SearchEngines } from "@/ui/data/search-engines";

import styles from "./customization.module.css";

// Backgrounds that show the Swash scene: the stored default and "scene".
export const SCENE_BACKGROUNDS = ["scene", "rgb(36, 36, 36)"];

export type NewTabShow = {
  clock: boolean;
  search: boolean;
  shortcuts: boolean;
  status: boolean;
};

const PARTS: { key: keyof NewTabShow; label: string }[] = [
  { key: "clock", label: "Clock and greeting" },
  { key: "search", label: "Search" },
  { key: "shortcuts", label: "Shortcuts" },
  { key: "status", label: "Swash status and balance" },
];

// Customize as a side panel (ADR 0012): the page stays in view, so every
// change shows at once. Escape or Done closes it.
export function CustomizePanel({
  background,
  searchEngine,
  datetime,
  show,
  onBackgroundChange,
  onSearchEngineChange,
  onDateTimeChange,
  onShowChange,
  onClose,
}: {
  background: string;
  searchEngine?: NewTabSearchEngine;
  datetime?: NewTabDateTime;
  show: NewTabShow;
  onBackgroundChange: (background: string) => void;
  onSearchEngineChange: (searchEngine: NewTabSearchEngine) => void;
  onDateTimeChange: (datetime: NewTabDateTime) => void;
  onShowChange: (show: NewTabShow) => void;
  onClose: () => void;
}): ReactNode {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  const time = datetime || { h24: true, seconds: false };
  const kind = SCENE_BACKGROUNDS.includes(background)
    ? "scene"
    : background === "unsplash"
      ? "photo"
      : "colour";

  useEffect(() => {
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const kinds = [
    {
      value: "scene",
      label: "Swash scene",
      pick: () => onBackgroundChange("scene"),
    },
    {
      value: "photo",
      label: "Photo",
      pick: () => onBackgroundChange("unsplash"),
    },
    {
      value: "colour",
      label: "Colour",
      pick: () => kind !== "colour" && onBackgroundChange(NewTabColors[15]),
    },
  ];

  return (
    <aside
      ref={ref}
      className={styles.panel}
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
    >
      <div className={styles.top}>
        <h2 id={`${id}-title`} className={"card-title"}>
          Customize
        </h2>
        <Button text={"Done"} onClick={onClose} />
      </div>
      <p className={"small muted"}>
        Changes show on the page as you make them.
      </p>

      <fieldset className={styles.group}>
        <legend className={styles.heading}>Background</legend>
        <div className={styles.kinds}>
          {kinds.map((item) => (
            <label
              key={item.value}
              className={clsx(styles.kind, {
                [styles.on]: kind === item.value,
              })}
            >
              <input
                type={"radio"}
                name={`${id}-kind`}
                className={"sr-only"}
                checked={kind === item.value}
                onChange={item.pick}
              />
              <span
                className={clsx(styles.thumb, styles[item.value])}
                style={
                  item.value === "colour" && kind === "colour"
                    ? { background }
                    : undefined
                }
              />
              <span className={styles.kindName}>{item.label}</span>
            </label>
          ))}
        </div>
        {kind === "scene" ? (
          <p className={"small muted"}>The scene follows the time of day.</p>
        ) : kind === "photo" ? (
          <p className={"small muted"}>A new photo from Unsplash each day.</p>
        ) : (
          <div className={styles.swatches}>
            {NewTabColors.map((color, index) => (
              <label
                key={color}
                className={clsx(styles.swatch, {
                  [styles.on]: background === color,
                })}
                style={{ background: color }}
              >
                <input
                  type={"radio"}
                  name={`${id}-colour`}
                  className={"sr-only"}
                  checked={background === color}
                  onChange={() => onBackgroundChange(color)}
                />
                <span className={"sr-only"}>Colour {index + 1}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.heading}>Search with</legend>
        <div className={styles.segmented}>
          {SearchEngines.map((engine) => (
            <label
              key={engine.title}
              className={clsx(styles.segment, {
                [styles.on]: searchEngine?.title === engine.title,
              })}
            >
              <input
                type={"radio"}
                name={`${id}-engine`}
                className={"sr-only"}
                checked={searchEngine?.title === engine.title}
                onChange={() => onSearchEngineChange(engine)}
              />
              {engine.title}
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.group}>
        <p className={styles.heading}>Clock</p>
        <div className={styles.toggle}>
          <label htmlFor={`${id}-h24`}>24-hour clock</label>
          <Switch
            size={"small"}
            id={`${id}-h24`}
            checked={time.h24}
            onChange={(e) =>
              onDateTimeChange({ ...time, h24: e.target.checked })
            }
          />
        </div>
        <div className={styles.toggle}>
          <label htmlFor={`${id}-seconds`}>Show seconds</label>
          <Switch
            size={"small"}
            id={`${id}-seconds`}
            checked={time.seconds}
            onChange={(e) =>
              onDateTimeChange({ ...time, seconds: e.target.checked })
            }
          />
        </div>
      </div>

      <div className={styles.group}>
        <p className={styles.heading}>Show on the page</p>
        {PARTS.map((part) => (
          <div key={part.key} className={styles.toggle}>
            <label htmlFor={`${id}-${part.key}`}>{part.label}</label>
            <Switch
              size={"small"}
              id={`${id}-${part.key}`}
              checked={show[part.key]}
              onChange={(e) =>
                onShowChange({ ...show, [part.key]: e.target.checked })
              }
            />
          </div>
        ))}
      </div>
    </aside>
  );
}
