import clsx from "clsx";
import { ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";

import { StreamCategory } from "@/enums/stream.enum";
import { MessageRecord } from "@/types/message.type";
import { RemoveButton } from "@/ui/components/button/remove";
import { DataView } from "@/ui/components/data-accordion/data-view";

import styles from "./data-accordion.module.css";

// Each category gets an outline icon (24 px grid, 2 px strokes) and a brand
// tone, like the steps above the list (ADR 0019).
const CATEGORY: Record<StreamCategory, { tone: string; path: string }> = {
  [StreamCategory.SEARCH]: {
    tone: styles.mint,
    path: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  },
  [StreamCategory.GENERAL]: {
    tone: styles.lilac,
    path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9",
  },
  [StreamCategory.SHOPPING]: {
    tone: styles.yellow,
    path: "M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2",
  },
  [StreamCategory.SOCIAL]: {
    tone: styles.lilac,
    path: "M4 5h16v11H9l-5 4V5z",
  },
  [StreamCategory.MUSIC]: {
    tone: styles.lime,
    path: "M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  },
  [StreamCategory.NEWS]: {
    tone: styles.mint,
    path: "M5 4h11v16H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zM16 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3",
  },
  [StreamCategory.BEAUTY]: {
    tone: styles.yellow,
    path: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
  },
};

function hostOf(origin?: string): string {
  try {
    return origin ? new URL(origin).host : "Unknown site";
  } catch {
    return "Unknown site";
  }
}

// Seconds left until `end`, ticking once a second; the timer stops at zero
// and `onEnd` runs once.
function useSecondsLeft(end: number, onEnd: () => void): number {
  const left = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  const [seconds, setSeconds] = useState<number>(left);
  const ended = useRef(onEnd);
  ended.current = onEnd;
  useEffect(() => {
    const tick = () => {
      const next = left();
      setSeconds(next);
      if (next <= 0) {
        clearInterval(timer);
        ended.current();
      }
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);
  return seconds;
}

// One item waiting to be sent: its site, a countdown ring, the remove
// button, and its data behind a chevron (ADR 0019).
export function DataAccordion({
  item,
  delayMinutes,
  removeMessage,
  onExpire,
}: {
  item: MessageRecord;
  // The send delay preference, in minutes as the Your data page shows it.
  delayMinutes: number;
  removeMessage: (record: MessageRecord) => void;
  // Runs once when the item's time is up, so the page can drop it.
  onExpire: (record: MessageRecord) => void;
}): ReactNode {
  const id = useId();
  const [expanded, setExpanded] = useState<boolean>(false);

  const message = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { origin, ...rest } = item.message;
    return rest;
  }, [item.message]);
  const host = hostOf(item.message.origin);
  const category =
    CATEGORY[message.header?.category] ?? CATEGORY[StreamCategory.GENERAL];

  // The timestamp is in milliseconds (R02).
  const total = Math.max(1, delayMinutes * 60);
  const seconds = useSecondsLeft(item.timestamp + delayMinutes * 60000, () =>
    onExpire(item),
  );
  if (seconds <= 0) return null;
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <li className={clsx(styles.item, { [styles.open]: expanded })}>
      <div className={styles.row}>
        <button
          type={"button"}
          className={styles.toggle}
          aria-expanded={expanded}
          aria-controls={`${id}-data`}
          onClick={() => setExpanded(!expanded)}
        >
          <span className={clsx(styles.tile, category.tone)} aria-hidden={true}>
            <svg viewBox={"0 0 24 24"}>
              <path d={category.path} />
            </svg>
          </span>
          <span className={styles.text}>
            <span className={styles.host}>{host}</span>
            <span className={styles.module}>
              {message.header?.module}
              <span className={"sr-only"}>
                {expanded ? ", hide data" : ", show data"}
              </span>
            </span>
          </span>
          <svg
            className={styles.chevron}
            viewBox={"0 0 24 24"}
            aria-hidden={true}
          >
            <path d={"M6 9l6 6 6-6"} />
          </svg>
        </button>
        {/* A pill that drains as the time runs out; soft red in the last
            30 s. Only the time shows, so a long list stays quiet. */}
        <span
          className={clsx(styles.timer, { [styles.ending]: seconds <= 30 })}
          title={"Time left before it is sent"}
        >
          <i
            className={styles.fill}
            style={{ transform: `scaleX(${seconds / total})` }}
            aria-hidden={true}
          />
          <span className={styles.time}>
            <span className={"sr-only"}>Sends in </span>
            {time}
          </span>
        </span>
        <RemoveButton
          onClick={(e) => {
            e.stopPropagation();
            removeMessage(item);
          }}
        />
      </div>
      {expanded ? (
        <div id={`${id}-data`} className={styles.details}>
          <DataView message={message} timestamp={item.timestamp} />
        </div>
      ) : null}
    </li>
  );
}
