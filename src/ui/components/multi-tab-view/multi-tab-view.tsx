import clsx from "clsx";
import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from "react";

import styles from "./multi-tab-view.module.css";

function TabPanel({
  children,
  index,
  value,
}: {
  children?: ReactNode;
  index: number;
  value: number;
}) {
  return (
    <div
      role={"tabpanel"}
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
    >
      {children}
    </div>
  );
}

// A segmented tab group (ADR 0003): 44 px targets and the outlined lilac
// selected state. Pass `value` to control the open tab from the address.
export function MultiTabView({
  tabs,
  action,
  label = "tabs",
  value,
  onTabChange,
}: {
  tabs: { label: ReactNode; content: ReactNode }[];
  action?: ReactNode;
  label?: string;
  value?: number;
  onTabChange?: (index: number) => void;
}) {
  const [inner, setInner] = useState(0);
  const active = value ?? inner;
  const list = useRef<HTMLDivElement>(null);

  // On a narrow screen the chosen tab scrolls into view.
  useEffect(() => {
    const tab = list.current?.children[active] as HTMLElement | undefined;
    if (!list.current || !tab) return;
    list.current.scrollLeft =
      tab.offsetLeft - (list.current.clientWidth - tab.offsetWidth) / 2;
  }, [active]);

  // Arrows, Home and End move the focus; Enter or Space opens the tab.
  const onKeyDown = (event: KeyboardEvent) => {
    const all = Array.from(
      list.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [],
    );
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = {
      ArrowLeft: (at - 1 + all.length) % all.length,
      ArrowRight: (at + 1) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    all[to].focus();
  };

  return (
    <div className={"flex col gap32"}>
      <div className={clsx("flex align-center justify-between", styles.header)}>
        <div
          ref={list}
          role={"tablist"}
          className={styles.container}
          aria-label={label}
          onKeyDown={onKeyDown}
        >
          {tabs.map((tab, index) => (
            <button
              type={"button"}
              role={"tab"}
              className={clsx(styles.item, {
                [styles.selected]: index === active,
              })}
              key={index}
              id={`tab-${index}`}
              aria-selected={index === active}
              aria-controls={`tabpanel-${index}`}
              tabIndex={index === active ? 0 : -1}
              onClick={() => {
                if (index === active) return;
                setInner(index);
                if (onTabChange) onTabChange(index);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {action}
      </div>
      {tabs.map((tab, index) => (
        <TabPanel key={index} value={active} index={index}>
          {index === active ? tab.content : null}
        </TabPanel>
      ))}
    </div>
  );
}
