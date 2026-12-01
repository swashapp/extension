import clsx from "clsx";
import { ReactNode, useId, useState } from "react";

import { Any } from "@/types/any.type";
import { Message } from "@/types/message.type";
import { CopyButton } from "@/ui/components/copy-button/copy-button";
import { purgeString } from "@/utils/string.util";

import styles from "./data-view.module.css";

type View = "readable" | "code";

function readView(): View {
  try {
    return localStorage.getItem("dataView") === "code" ? "code" : "readable";
  } catch {
    return "readable";
  }
}

// "createdAt" or "search_term" -> "Created at", "Search term".
function label(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function text(value: Any): string {
  if (value === null || value === undefined || value === "") return "None";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string")
    return value.replace(/^https?:\/\/(www\.)?/, "");
  if (Array.isArray(value))
    return value.every((item) => typeof item !== "object")
      ? value.join(", ")
      : `${value.length} ${value.length === 1 ? "item" : "items"}`;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// The collected fields as label/value rows; nested objects one level deep
// become "Parent · child" rows, deeper ones stay as text.
function rows(data: Any, prefix = "", depth = 0): [string, string][] {
  if (data === null || typeof data !== "object" || Array.isArray(data))
    return [[prefix || "Value", text(data)]];
  return Object.entries(data).flatMap(([key, value]) => {
    const name = prefix ? `${prefix} · ${label(key)}` : label(key);
    return value && typeof value === "object" && !Array.isArray(value)
      ? depth < 1
        ? rows(value, name, depth + 1)
        : [[name, text(value)] as [string, string]]
      : [[name, text(value)] as [string, string]];
  });
}

// JSON with keys, strings and numbers in brand colours.
function highlight(json: string): ReactNode[] {
  const token =
    /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of json.matchAll(token)) {
    const at = match.index ?? 0;
    if (at > last) out.push(json.slice(last, at));
    const [whole, string, colon, literal] = match;
    if (string && colon) {
      out.push(
        <span key={at} className={styles.key}>
          {string}
        </span>,
        colon,
      );
    } else if (string) {
      out.push(
        <span key={at} className={styles.string}>
          {string}
        </span>,
      );
    } else {
      out.push(
        <span key={at} className={literal ? styles.literal : styles.number}>
          {whole}
        </span>,
      );
    }
    last = at + whole.length;
  }
  out.push(json.slice(last));
  return out;
}

// One waiting item, readable by default with its exact data on a Code tab
// (ADR 0017). The chosen tab is remembered for the next item.
export function DataView({
  message,
  timestamp,
}: {
  message: Message;
  timestamp: number;
}): ReactNode {
  const id = useId();
  const [view, setView] = useState<View>(readView);
  const choose = (next: View) => {
    setView(next);
    try {
      localStorage.setItem("dataView", next);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit.
    }
  };

  const identity = message.identity ?? ({} as Message["identity"]);
  const sentWith: [string, string][] = (
    [
      ["Country", identity.country],
      ["City", identity.city],
      ["Age", identity.age],
      ["Gender", identity.gender],
      ["Income", identity.income],
      ["Language", identity.language],
      ["Device", identity.platform],
      [
        "Wallet",
        identity.publisherId ? purgeString(identity.publisherId, 6) : "",
      ],
    ] as [string, Any][]
  )
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    )
    .map(([name, value]) => [name, text(value)]);
  const json = JSON.stringify(message, null, 2);

  return (
    <div className={styles.view}>
      <div className={styles.bar}>
        <div className={styles.tabs} role={"tablist"} aria-label={"View"}>
          {(["readable", "code"] as View[]).map((option) => (
            <button
              key={option}
              type={"button"}
              role={"tab"}
              id={`${id}-${option}`}
              aria-selected={view === option}
              aria-controls={`${id}-panel`}
              className={clsx(styles.tab, { [styles.on]: view === option })}
              onClick={() => choose(option)}
            >
              {option === "readable" ? "Readable" : "Code"}
            </button>
          ))}
        </div>
        {view === "code" ? (
          <CopyButton text={json} label={"Copy item data"} />
        ) : null}
      </div>
      <div
        id={`${id}-panel`}
        role={"tabpanel"}
        aria-labelledby={`${id}-${view}`}
        className={styles.panel}
      >
        {view === "readable" ? (
          <>
            <div className={styles.group}>
              <h4 className={styles.heading}>What was collected</h4>
              <dl className={styles.fields}>
                {rows(message.data).map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {sentWith.length > 0 ? (
              <div className={styles.group}>
                <h4 className={styles.heading}>Sent with it</h4>
                <ul className={styles.chips}>
                  {sentWith.map(([name, value]) => (
                    <li key={name} className={styles.chip}>
                      <span>{name}</span> {value}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className={styles.meta}>
              Collected at{" "}
              {new Date(timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
              {message.header?.privacyLevel !== undefined
                ? ` · privacy level ${message.header.privacyLevel}`
                : ""}
            </p>
          </>
        ) : (
          <pre className={styles.code}>
            <code>{highlight(json)}</code>
          </pre>
        )}
      </div>
    </div>
  );
}
