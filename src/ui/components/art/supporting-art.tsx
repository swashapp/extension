// Ported from the Swash website (src/components/hero-art/supporting-art.tsx) so the
// dashboard shares its illustration family (owner request, 2026-11-30).
import { ComputerArt } from "./computer-art";
import { Illustration } from "./illustration-symbol";

export type SupportingScene =
  | "human"
  | "browser"
  | "earn"
  | "friends"
  | "donate"
  | "message"
  | "support"
  | "advertise"
  // New in the extension, drawn in the same style: no website equivalent.
  | "mobile"
  | "empty";

export function SupportingArt({
  scene,
  className,
}: {
  scene: SupportingScene;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 520 360"
      aria-hidden="true"
      focusable="false"
    >
      <g
        stroke="var(--art-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <ellipse
          cx="260"
          cy="309"
          rx="155"
          ry="9"
          fill="var(--art-shadow)"
          stroke="none"
          opacity=".2"
        />
        {scene === "mobile" || scene === "empty" ? (
          <Illustration
            name={scene === "mobile" ? "phone" : "empty-list"}
            x="125"
            y="30"
            width="270"
            height="270"
          />
        ) : scene === "browser" ? (
          <ComputerArt x="58" y="26" width="404" height="289" />
        ) : scene === "human" || scene === "friends" ? (
          <>
            <rect
              x={scene === "friends" ? 91 : 155}
              y="58"
              width="210"
              height="246"
              rx="24"
              fill="var(--art-paper)"
            />
            <Illustration
              name="human"
              x={scene === "friends" ? 106 : 170}
              y="104"
              width="180"
              height="180"
            />
            {scene === "friends" && (
              <>
                <rect
                  x="285"
                  y="126"
                  width="146"
                  height="176"
                  rx="20"
                  fill="var(--art-secondary)"
                />
                <Illustration
                  name="human"
                  x="291"
                  y="163"
                  width="134"
                  height="134"
                />
              </>
            )}
            <path
              d={scene === "friends" ? "M115 82h65" : "M179 82h65"}
              fill="none"
            />
          </>
        ) : scene === "earn" ? (
          <>
            <rect
              x="130"
              y="79"
              width="228"
              height="186"
              rx="22"
              fill="var(--art-paper)"
            />
            <Illustration name="gift" x="230" y="36" width="150" height="150" />
            <path
              d="M105 164h290v117q0 23-23 23H128q-23 0-23-23Z"
              fill="var(--art-secondary)"
            />
            <rect
              x="328"
              y="207"
              width="85"
              height="49"
              rx="15"
              fill="var(--art-paper)"
            />
            <circle cx="350" cy="232" r="5" fill="var(--art-ink)" />
            <path d="M128 194h87" fill="none" />
          </>
        ) : scene === "donate" ? (
          <>
            <path
              d="M120 301V134q0-69 83-69t83 69v167Z"
              fill="var(--art-paper)"
            />
            <Illustration
              name="flower"
              x="179"
              y="85"
              width="224"
              height="224"
            />
            <circle cx="146" cy="168" r="28" fill="var(--art-accent)" />
            <path d="m134 167 9 9 16-19" fill="none" />
          </>
        ) : scene === "advertise" ? (
          <>
            <rect
              x="90"
              y="69"
              width="340"
              height="233"
              rx="20"
              fill="var(--art-paper)"
            />
            <path d="M90 106h340" fill="none" />
            <circle cx="111" cy="88" r="4" fill="var(--art-secondary)" />
            <path d="M136 88h80M114 136h139m-139 14h98" fill="none" />
            <rect
              x="114"
              y="180"
              width="192"
              height="99"
              rx="12"
              fill="var(--art-secondary)"
            />
            <rect
              x="323"
              y="127"
              width="84"
              height="152"
              rx="12"
              fill="var(--art-accent)"
            />
            <path
              d="m339 213 19-29 17 17 16-11M131 253l35-43 34 29 37-19 52 33"
              fill="none"
            />
          </>
        ) : (
          <>
            <rect
              x="113"
              y="70"
              width="280"
              height="229"
              rx="24"
              fill="var(--art-secondary)"
            />
            <Illustration
              name={scene === "support" ? "question-badge" : "message"}
              x="160"
              y="76"
              width="190"
              height="190"
            />
            <path d="M153 269h107" fill="none" />
          </>
        )}
      </g>
    </svg>
  );
}
