import clsx from "clsx";
import { CSSProperties, ReactNode } from "react";

import styles from "./scene.module.css";

// The new-tab landscape (ADR 0011). The sky blends through the day, the sun
// and moon travel along an arc by the real time, and the hills take the
// light of the hour. Everything is drawn here, so nothing loads from outside.

type Rgb = [number, number, number];

function hex(value: string): Rgb {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Night and dusk come from main's palette (ADR 0027): its deeper purple
// shaded toward black for the night sky and hills, its lilac for dawn and the
// dusk hills, and pink, orange and yellow for the warm horizon. Day keys keep
// the mint-family greens of the original scene.
const PURPLE = "#d4aeed";
const DEEP_PURPLE = "#cc88f9";
const PINK = "#ffc5c5";
const ORANGE = "#ffd1a6";
const YELLOW = "#fbe159";

// Scale a colour toward black (k = 1 keeps it), or blend two colours.
function shade(value: string, k: number): string {
  const [r, g, b] = hex(value).map((v) => Math.round(v * k));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function blend(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const NIGHT = {
  sky: [shade(DEEP_PURPLE, 0.12), shade(DEEP_PURPLE, 0.22)] as [string, string],
  hills: [shade(DEEP_PURPLE, 0.17), shade(DEEP_PURPLE, 0.22)] as [
    string,
    string,
  ],
};

// Colours at key minutes of the day: sky top, sky bottom, near hill, far hill.
const KEYS: { at: number; sky: [string, string]; hills: [string, string] }[] = [
  { at: 0, ...NIGHT },
  {
    at: 330,
    sky: [shade(DEEP_PURPLE, 0.22), shade(DEEP_PURPLE, 0.55)],
    hills: [shade(DEEP_PURPLE, 0.21), shade(DEEP_PURPLE, 0.27)],
  },
  {
    at: 390,
    sky: [PURPLE, blend(PINK, YELLOW, 0.5)],
    hills: ["#7fb8a0", "#a7cdb4"],
  },
  { at: 480, sky: ["#9fdcc4", "#e9f7ef"], hills: ["#7fcfa9", "#b5e8d0"] },
  { at: 780, sky: ["#8fd3e0", "#f0f2a2"], hills: ["#8ccf9f", "#c3e6b0"] },
  { at: 1020, sky: ["#f6c77a", YELLOW], hills: ["#9fbf7f", "#d3d690"] },
  {
    at: 1110,
    sky: [shade(DEEP_PURPLE, 0.6), shade(blend(PINK, ORANGE, 0.6), 0.95)],
    hills: [shade(PURPLE, 0.58), shade(PURPLE, 0.78)],
  },
  {
    at: 1200,
    sky: [shade(DEEP_PURPLE, 0.32), shade(DEEP_PURPLE, 0.55)],
    hills: [shade(DEEP_PURPLE, 0.22), shade(DEEP_PURPLE, 0.29)],
  },
  { at: 1290, ...NIGHT },
  { at: 1440, ...NIGHT },
];

const SUNRISE = 360;
const SUNSET = 1110;

function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function luminance(rgb: string): number {
  const c = (rgb.match(/\d+/g) || []).map((v) => {
    const s = parseInt(v, 10) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function minutesOf(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

// The sky, hill colours, and whether dark or light text reads better on it.
export function sceneColours(minute: number, dark: boolean) {
  const next = KEYS.findIndex((key) => key.at > minute);
  const [a, b] = [KEYS[next - 1], KEYS[next]];
  const t = (minute - a.at) / (b.at - a.at);
  let top = mix(a.sky[0], b.sky[0], t);
  let bottom = mix(a.sky[1], b.sky[1], t);
  let near = mix(a.hills[0], b.hills[0], t);
  let far = mix(a.hills[1], b.hills[1], t);
  // The dark theme dims the scene a little toward charcoal; enough to calm
  // a bright day, not so much that a morning reads as an eclipse.
  if (dark) {
    const dim = (c: string, by: number) => {
      const v = (c.match(/\d+/g) || []).map(Number);
      const h = `#${v.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
      return mix(h, "#141414", by);
    };
    [top, bottom, near, far] = [
      dim(top, 0.2),
      dim(bottom, 0.2),
      dim(near, 0.3),
      dim(far, 0.3),
    ];
  }
  // Text sits on the upper sky: pick the ink with the higher contrast.
  const l = luminance(top);
  const onBlack = (l + 0.05) / 0.05;
  const onWhite = 1.05 / (l + 0.05);
  return { top, bottom, near, far, inkDark: onBlack > onWhite };
}

// Position on an arc over the right of the page, clear of the clock and
// search on the left, for t in [0, 1] from rising to setting.
function arc(t: number) {
  return { x: 48 + t * 48, y: 64 - Math.sin(Math.PI * t) * 50 };
}

// Scattered stars from a fixed seed, so they stay put between visits.
function seeded(n: number): number {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

const STARS = Array.from({ length: 60 }, (_, i) => ({
  x: seeded(i + 1) * 100,
  y: seeded(i + 101) * 55 + 1,
  r: seeded(i + 201) > 0.85 ? 1.6 : 1,
}));

export function Scene({ now, dark }: { now: Date; dark: boolean }): ReactNode {
  const minute = minutesOf(now);
  const colours = sceneColours(minute, dark);
  const day = minute >= SUNRISE && minute <= SUNSET;
  const t = day
    ? (minute - SUNRISE) / (SUNSET - SUNRISE)
    : ((minute - SUNSET + 1440) % 1440) / (1440 - (SUNSET - SUNRISE));
  const body = arc(Math.min(1, Math.max(0, t)));
  // Stars fade in as the sky darkens.
  const night = Math.max(0, 1 - luminance(colours.top) * 8);
  // The sun turns warmer near the horizon.
  const warm = day ? 1 - Math.sin(Math.PI * t) : 0;

  return (
    <div className={styles.scene} aria-hidden={true}>
      <svg
        className={styles.land}
        viewBox={"0 0 100 100"}
        preserveAspectRatio={"none"}
      >
        <defs>
          <linearGradient id={"scene-sky"} x1={"0"} y1={"0"} x2={"0"} y2={"1"}>
            <stop offset={"0"} stopColor={colours.top} />
            <stop offset={"0.7"} stopColor={colours.bottom} />
          </linearGradient>
        </defs>
        <rect width={"100"} height={"100"} fill={"url(#scene-sky)"} />
      </svg>

      {night > 0
        ? STARS.map((star, i) => (
            <span
              key={i}
              className={clsx(styles.star, {
                [styles.twinkle]: i % 3 === 0,
              })}
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.r * 2}px`,
                height: `${star.r * 2}px`,
                opacity: night * (i % 3 === 0 ? 0.9 : 0.55),
                animationDelay: `${(i % 7) * 0.6}s`,
              }}
            />
          ))
        : null}

      <span
        className={styles.orbit}
        style={
          {
            "--x": `${body.x}%`,
            "--y": `${body.y}%`,
          } as CSSProperties
        }
      >
        <span
          className={day ? styles.sun : styles.moon}
          style={
            day
              ? {
                  background: `radial-gradient(circle at 40% 38%, ${mix("#fff7c2", "#ffd27a", warm)} 0 30%, ${mix("#fbe159", "#f5a25a", warm)} 70%)`,
                  boxShadow: `0 0 0 1.25rem ${mix("#fbe159", "#f5a25a", warm)}33, 0 0 5rem 2rem ${mix("#fbe159", "#f5a25a", warm)}40`,
                }
              : undefined
          }
        />
      </span>

      <svg
        className={styles.land}
        viewBox={"0 0 100 100"}
        preserveAspectRatio={"none"}
      >
        {day ? (
          <g
            className={styles.clouds}
            fill={"#ffffff"}
            opacity={dark ? 0.35 : 0.55}
          >
            <ellipse cx={58} cy={14} rx={6} ry={2.2} />
            <ellipse cx={62} cy={12.5} rx={4} ry={2.6} />
            <ellipse cx={84} cy={30} rx={7} ry={2.4} />
            <ellipse cx={88} cy={28.4} rx={4.5} ry={2.8} />
          </g>
        ) : null}
        <path
          d={"M0 66 C 18 58, 30 60, 46 64 S 76 58, 100 63 L100 100 L0 100 Z"}
          fill={colours.far}
        />
        <path
          d={"M0 74 C 16 68, 34 70, 52 75 S 82 70, 100 72 L100 100 L0 100 Z"}
          fill={colours.near}
        />
        <path
          d={"M0 84 C 20 79, 40 82, 60 86 S 86 81, 100 83 L100 100 L0 100 Z"}
          fill={"#000000"}
          opacity={0.08}
        />
      </svg>
    </div>
  );
}
