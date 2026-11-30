import clsx from "clsx";
import { ReactNode, useId, useMemo, useState } from "react";

import { NewTabDateTime, NewTabSearchEngine } from "@/types/new-tab.type";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { MultiTabView } from "@/ui/components/multi-tab-view/multi-tab-view";
import { Switch } from "@/ui/components/switch/switch";
import { NewTabColors } from "@/ui/data/new-tab-colors";
import { SearchEngines } from "@/ui/data/search-engines";

import styles from "./customization.module.css";

export const CUSTOMIZE_TITLE = "dlg-customize-title";

// Backgrounds that show the Swash scene: the stored default and "scene".
const SCENE = ["scene", "rgb(36, 36, 36)"];

export function Customization({
  background,
  searchEngine,
  datetime,
  onBackgroundChange,
  onSearchEngineChange,
  onDateTimeChange,
}: {
  background?: string;
  searchEngine?: NewTabSearchEngine;
  datetime?: NewTabDateTime;
  onBackgroundChange: (background: string) => void;
  onSearchEngineChange: (searchEngine: NewTabSearchEngine) => void;
  onDateTimeChange: (datetime: NewTabDateTime) => void;
}): ReactNode {
  const name = useId();
  const h24Id = useId();
  const secondsId = useId();
  const [bg, setBg] = useState<string>(
    !background || SCENE.includes(background) ? "scene" : background,
  );
  const [engine, setEngine] = useState<string | undefined>(searchEngine?.title);
  const [time, setTime] = useState<NewTabDateTime>(
    datetime || { h24: true, seconds: false },
  );

  const pickBackground = (value: string) => {
    setBg(value);
    onBackgroundChange(value);
  };

  const tabs = useMemo(
    () => [
      {
        label: <p className={"bold"}>Background</p>,
        content: (
          <fieldset className={styles.fieldset}>
            <legend className={"sr-only"}>Background</legend>
            <div className={styles.kinds}>
              <label
                className={clsx(styles.kind, { [styles.on]: bg === "scene" })}
              >
                <input
                  type={"radio"}
                  name={`${name}-bg`}
                  className={"sr-only"}
                  checked={bg === "scene"}
                  onChange={() => pickBackground("scene")}
                />
                <span className={clsx(styles.preview, styles.scenePreview)} />
                <span className={"bold"}>Swash scene</span>
                <span className={"small muted"}>Changes through the day</span>
              </label>
              <label
                className={clsx(styles.kind, {
                  [styles.on]: bg === "unsplash",
                })}
              >
                <input
                  type={"radio"}
                  name={`${name}-bg`}
                  className={"sr-only"}
                  checked={bg === "unsplash"}
                  onChange={() => pickBackground("unsplash")}
                />
                <span className={clsx(styles.preview, styles.photoPreview)}>
                  <img src={"/images/logos/unsplash.png"} alt={""} />
                </span>
                <span className={"bold"}>Photo</span>
                <span className={"small muted"}>A new one from Unsplash</span>
              </label>
            </div>
            <p className={clsx("bold", styles.sub)}>Or a colour</p>
            <div className={styles.swatches}>
              {NewTabColors.map((color, index) => (
                <label
                  key={color}
                  className={clsx(styles.swatch, {
                    [styles.on]: bg === color,
                  })}
                  style={{ background: color }}
                >
                  <input
                    type={"radio"}
                    name={`${name}-bg`}
                    className={"sr-only"}
                    checked={bg === color}
                    onChange={() => pickBackground(color)}
                  />
                  <span className={"sr-only"}>Colour {index + 1}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ),
      },
      {
        label: <p className={"bold"}>Search engine</p>,
        content: (
          <fieldset className={styles.fieldset}>
            <legend className={"sr-only"}>Search engine</legend>
            <div className={styles.engines}>
              {SearchEngines.map((search) => (
                <label
                  key={search.title}
                  className={clsx(styles.engine, {
                    [styles.on]: engine === search.title,
                  })}
                >
                  <input
                    type={"radio"}
                    name={`${name}-engine`}
                    className={"sr-only"}
                    checked={engine === search.title}
                    onChange={() => {
                      setEngine(search.title);
                      onSearchEngineChange(search);
                    }}
                  />
                  <span className={styles.logo}>
                    <img src={search.logo} alt={""} />
                  </span>
                  <span className={"bold"}>{search.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ),
      },
      {
        label: <p className={"bold"}>Clock</p>,
        content: (
          <div className={"flex col"}>
            <div className={styles.toggle}>
              <label htmlFor={h24Id} className={"flex col gap4"}>
                <span className={"bold"}>24-hour clock</span>
                <span className={"small muted"}>
                  Show 18:30 instead of 6:30 PM.
                </span>
              </label>
              <Switch
                id={h24Id}
                checked={time.h24}
                onChange={(e) => {
                  const res = { ...time, h24: e.target.checked };
                  setTime(res);
                  onDateTimeChange(res);
                }}
              />
            </div>
            <div className={styles.toggle}>
              <label htmlFor={secondsId} className={"flex col gap4"}>
                <span className={"bold"}>Show seconds</span>
                <span className={"small muted"}>
                  The clock ticks every second.
                </span>
              </label>
              <Switch
                id={secondsId}
                checked={time.seconds}
                onChange={(e) => {
                  const res = { ...time, seconds: e.target.checked };
                  setTime(res);
                  onDateTimeChange(res);
                }}
              />
            </div>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bg, engine, time, name, h24Id, secondsId],
  );

  return (
    <DialogBody wide>
      <h2 id={CUSTOMIZE_TITLE} className={"card-title"}>
        Customize new tab
      </h2>
      <MultiTabView tabs={tabs} label={"Settings"} />
      <DialogFooter />
    </DialogBody>
  );
}
