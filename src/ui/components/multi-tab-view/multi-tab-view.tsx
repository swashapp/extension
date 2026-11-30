import { Tab, Tabs as MuiTabs, styled } from "@mui/material";
import clsx from "clsx";
import { ReactNode, useState } from "react";

import styles from "./multi-tab-view.module.css";

// One row; on narrow screens it scrolls sideways instead of wrapping into a
// tall pill, and keeps the chosen tab in view.
const SegmentedTabs = styled(MuiTabs)({
  minHeight: 0,
  "& .MuiTabs-flexContainer": {
    gap: 4,
  },
  "& .MuiTabs-indicator": {
    display: "none",
  },
});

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

  return (
    <div className={"flex col gap32"}>
      <div className={clsx("flex align-center justify-between", styles.header)}>
        <SegmentedTabs
          className={styles.container}
          variant={"scrollable"}
          scrollButtons={false}
          value={active}
          aria-label={label}
          onChange={(_event, index: number) => {
            setInner(index);
            if (onTabChange) onTabChange(index);
          }}
        >
          {tabs.map((tab, index) => (
            <Tab
              disableRipple
              className={clsx(styles.item, {
                [styles.selected]: index === active,
              })}
              key={index}
              value={index}
              label={tab.label}
              id={`tab-${index}`}
            />
          ))}
        </SegmentedTabs>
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
