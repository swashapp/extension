import clsx from "clsx";
import { ReactNode, useEffect, useId, useRef, useState } from "react";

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

// The engine's square icon from the favicon service the shortcuts use; its
// initial if the icon cannot load.
function EngineIcon({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState<boolean>(false);
  if (failed)
    return (
      <span className={styles.engineInitial} aria-hidden={true}>
        {title[0]}
      </span>
    );
  return (
    <img
      className={styles.engineIcon}
      src={`https://www.google.com/s2/favicons?sz=128&domain_url=${new URL(url).origin}`}
      alt={""}
      onError={() => setFailed(true)}
    />
  );
}

// Eleven colours shown first; "More colours" opens the rest.
const FEATURED = [1, 3, 5, 9, 11, 15, 16, 19, 20, 23, 28].map(
  (index) => NewTabColors[index],
);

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
  photoThumb,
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
  photoThumb?: string;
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
  const [allColours, setAllColours] = useState<boolean>(
    kind === "colour" && !FEATURED.includes(background),
  );
  const colours = allColours ? NewTabColors : FEATURED;

  useEffect(() => {
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    // A press outside the panel closes it, except inside a dialog or menu
    // the panel opened (they render outside it).
    const onPress = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || ref.current?.contains(target)) return;
      // The Customize button toggles the panel itself.
      if (
        target.closest(
          '[role="dialog"], [role="presentation"], [data-customize-toggle]',
        )
      )
        return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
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
                    : item.value === "photo" && photoThumb
                      ? { backgroundImage: `url("${photoThumb}")` }
                      : undefined
                }
              >
                {item.value === "photo" && !photoThumb ? (
                  <svg viewBox={"0 0 24 24"} aria-hidden={true}>
                    <rect x={3} y={5} width={18} height={14} rx={2.5} />
                    <circle cx={9} cy={10} r={1.75} />
                    <path d={"M4 17l5-5 4 4 2.5-2.5L20 17"} />
                  </svg>
                ) : null}
              </span>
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
            {colours.map((color) => (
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
                <span className={"sr-only"}>
                  Colour {NewTabColors.indexOf(color) + 1}
                </span>
              </label>
            ))}
            <button
              type={"button"}
              className={styles.more}
              aria-expanded={allColours}
              onClick={() => setAllColours(!allColours)}
            >
              {allColours ? "Fewer" : "More"}
              <span className={"sr-only"}> colours</span>
            </button>
          </div>
        )}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.heading}>
          Search with
          {searchEngine ? (
            <span className={styles.current}> · {searchEngine.title}</span>
          ) : null}
        </legend>
        <div className={styles.engines}>
          {SearchEngines.map((engine) => (
            <label
              key={engine.title}
              className={clsx(styles.engine, {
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
              <EngineIcon url={engine.url} title={engine.title} />
              <span className={styles.tip}>{engine.title}</span>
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
