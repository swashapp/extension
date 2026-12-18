import clsx from "clsx";
import { ReactNode, useId, useLayoutEffect, useRef, useState } from "react";

import { Illustration } from "@/ui/components/art/illustration-symbol";

import styles from "./share-flow.module.css";

// The website's worked example (invite-friends page): a friend's activity
// earns $375; they keep $300 and $75 goes to Swash; 25% of Swash's share
// ($18.75) is the referral reward, split by the link's ratio.
const EARNED = 375;
const SWASH = 75;
const REWARD = 18.75;

function money(value: number): string {
  return `$${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

type Key = "keep" | "swash" | "swashKeeps" | "reward" | "you" | "friend";

type Part = {
  id: Key;
  label: string;
  note: string;
  weight: number;
  // On the path from your friend's earnings to your reward.
  path?: boolean;
  // Whose money the slice is, drawn before the label.
  person?: Person;
};

// "You" share the link; the friend joined through it. Same drawings as the
// website's chart (ADR 0040).
type Person = "you" | "friend";

// A ribbon from a slice to one slice it splits into; `weight` is that
// slice's share of the money.
type Link = { from: Key; to: Key; weight: number; className?: string };

type Ribbon = {
  key: string;
  d: string;
  from: string;
  to: string;
  vertical: boolean;
  delay: number;
  className?: string;
};

const GAP = 2;

function Avatar({ person }: { person: Person }): ReactNode {
  return (
    <svg className={styles.avatar} viewBox="0 0 40 40" aria-hidden={true}>
      <circle cx="20" cy="20" r="19" fill="var(--art-paper)" />
      <Illustration
        name={person === "you" ? "human-long" : "human"}
        x={4}
        y={5}
        width={32}
      />
    </svg>
  );
}

function Column({ parts }: { parts: Part[] }): ReactNode {
  return (
    <div className={styles.column}>
      {parts
        .filter((part) => part.weight > 0)
        .map((part) => (
          <div
            key={part.id}
            data-part={part.id}
            className={clsx(styles.part, styles[part.id], {
              [styles.path]: part.path,
            })}
            style={{ flexGrow: part.weight }}
          >
            <span className={styles.label}>
              {part.person && <Avatar person={part.person} />}
              <b>{part.label}</b>
            </span>
            <small>{part.note}</small>
          </div>
        ))}
    </div>
  );
}

const round = (value: number): number => Math.round(value * 10) / 10;

// Splits [start, end] into one band per weight, `GAP` apart.
function split(start: number, end: number, weights: number[]): number[][] {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const room = Math.max(0, end - start - GAP * (weights.length - 1));
  let at = start;
  return weights.map((weight) => {
    const band = [at, at + (room * weight) / total];
    at = band[1] + GAP;
    return band;
  });
}

// The straight part of a slice's edge, inside its rounded corners.
function straight(start: number, end: number, radius: number): number[] {
  return end - start > radius * 2
    ? [start + radius, end - radius]
    : [(start + end) / 2, (start + end) / 2];
}

// Ribbon shapes from the slices' measured boxes. Each ends 1px under its
// slices so no seam shows, and only on the straight part of their edges, so
// it never crosses a rounded corner (ADR 0025).
function measure(zoom: HTMLElement, links: Link[]): Ribbon[] {
  const box = zoom.getBoundingClientRect();
  const slice = (key: Key) => {
    const element = zoom.querySelector<HTMLElement>(`[data-part="${key}"]`);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      left: rect.left - box.left,
      top: rect.top - box.top,
      right: rect.right - box.left,
      bottom: rect.bottom - box.top,
      radius: parseFloat(style.borderTopLeftRadius) || 0,
      color: style.backgroundColor,
    };
  };

  const ribbons: Ribbon[] = [];
  const sources = [...new Set(links.map((link) => link.from))];
  sources.forEach((from, group) => {
    const source = slice(from);
    const targets = links
      .filter((link) => link.from === from)
      .map((link) => ({ link, box: slice(link.to) }));
    if (!source || targets.some((target) => !target.box)) return;
    // Narrow cards stack the columns, so the ribbons run down.
    const vertical = targets[0].box!.top >= source.bottom - 1;
    const edge = vertical
      ? straight(source.left, source.right, source.radius)
      : straight(source.top, source.bottom, source.radius);
    const bands = split(
      edge[0],
      edge[1],
      targets.map((target) => target.link.weight),
    );

    targets.forEach(({ link, box: target }, index) => {
      const [a0, a1] = bands[index].map(round);
      const [b0, b1] = (
        vertical
          ? straight(target!.left, target!.right, target!.radius)
          : straight(target!.top, target!.bottom, target!.radius)
      ).map(round);
      const start = round(vertical ? source.bottom : source.right);
      const end = round(vertical ? target!.top : target!.left);
      const mid = round((start + end) / 2);
      const d = vertical
        ? `M${a0} ${start - 1}V${start}C${a0} ${mid} ${b0} ${mid} ${b0} ${end}V${end + 1}H${b1}V${end}C${b1} ${mid} ${a1} ${mid} ${a1} ${start}V${start - 1}Z`
        : `M${start - 1} ${a0}H${start}C${mid} ${a0} ${mid} ${b0} ${end} ${b0}H${end + 1}V${b1}H${end}C${mid} ${b1} ${mid} ${a1} ${start} ${a1}H${start - 1}Z`;
      ribbons.push({
        key: `${link.from}-${link.to}`,
        d,
        from: source.color,
        to: target!.color,
        vertical,
        delay: group ? 540 : 180,
        className: link.className,
      });
    });
  });
  return ribbons;
}

// How a referral bonus is shared (ADR 0017, 0025): three columns joined by
// ribbons, each slice splitting into the slices of the next column. The last
// column follows `share`, the referrer's percent. Hovering the chart
// highlights the path to your reward, or to your friend's when their slice
// is hovered.
export function ShareFlow({ share }: { share: number }): ReactNode {
  const you = (REWARD * share) / 100;
  const keep = EARNED - SWASH;
  const zoom = useRef<HTMLDivElement>(null);
  const gradient = useId().replace(/:/g, "");
  const [ribbons, setRibbons] = useState<Ribbon[]>([]);

  useLayoutEffect(() => {
    const element = zoom.current;
    if (!element) return;
    const links: Link[] = (
      [
        { from: "swash", to: "swashKeeps", weight: 75 },
        {
          from: "swash",
          to: "reward",
          weight: 25,
          className: styles.ribbonPath,
        },
        {
          from: "reward",
          to: "you",
          weight: share,
          className: clsx(styles.ribbonPath, styles.ribbonYou),
        },
        {
          from: "reward",
          to: "friend",
          weight: 100 - share,
          className: styles.ribbonFriend,
        },
      ] as Link[]
    ).filter((link) => link.weight > 0);

    const update = () => setRibbons(measure(element, links));
    update();
    // The slices also resize while their size transition runs.
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element
      .querySelectorAll("[data-part]")
      .forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, [share]);

  return (
    <figure className={styles.flow}>
      <div className={styles.frame}>
        <div className={styles.zoom} ref={zoom}>
          <svg className={styles.ribbons} aria-hidden={true}>
            <defs>
              {ribbons.map((ribbon) => (
                <linearGradient
                  key={ribbon.key}
                  id={`${gradient}-${ribbon.key}`}
                  x2={ribbon.vertical ? 0 : 1}
                  y2={ribbon.vertical ? 1 : 0}
                >
                  <stop offset={0} stopColor={ribbon.from} />
                  <stop offset={1} stopColor={ribbon.to} stopOpacity={0.75} />
                </linearGradient>
              ))}
            </defs>
            {ribbons.map((ribbon) => (
              <path
                key={ribbon.key}
                className={clsx(styles.ribbon, ribbon.className)}
                d={ribbon.d}
                fill={`url(#${gradient}-${ribbon.key})`}
                style={{ animationDelay: `${ribbon.delay}ms` }}
              />
            ))}
          </svg>
          <Column
            parts={[
              {
                id: "keep",
                label: `They keep ${money(keep)}`,
                note: "80% of what your friend earns",
                weight: 80,
                person: "friend",
              },
              {
                id: "swash",
                label: `Swash ${money(SWASH)}`,
                note: "20%",
                weight: 20,
                path: true,
              },
            ]}
          />
          <div aria-hidden={true} />
          <Column
            parts={[
              {
                id: "swashKeeps",
                label: `Swash keeps ${money(SWASH - REWARD)}`,
                note: "75% of Swash’s share",
                weight: 75,
              },
              {
                id: "reward",
                label: `Referral reward ${money(REWARD)}`,
                note: "25%",
                weight: 25,
                path: true,
              },
            ]}
          />
          <div aria-hidden={true} />
          <Column
            parts={[
              {
                id: "you",
                label: `You ${money(you)}`,
                note: `your ${share}%`,
                weight: share,
                path: true,
                person: "you",
              },
              {
                id: "friend",
                label: `Your friend ${money(REWARD - you)}`,
                note: `their ${100 - share}%`,
                weight: 100 - share,
                person: "friend",
              },
            ]}
          />
        </div>
      </div>
      <figcaption className={"small muted"}>
        Example amounts from the Swash website when your friend earns{" "}
        {money(EARNED)}. Real rewards depend on what your friends earn.
      </figcaption>
    </figure>
  );
}
