// Ported from the Swash website (src/components/hero-art/illustration-symbol.tsx) so the
// dashboard shares its illustration family (owner request, 2026-11-30).
import type { SVGProps } from "react";

/** Reusable matte objects; official marks and real product captures stay separate. */
export function Illustration({
  name,
  x = 0,
  y = 0,
  width = 100,
  height = width,
  strokeWidth = 2.5,
  ...props
}: SVGProps<SVGSVGElement> & { name: string }) {
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox="0 0 100 100"
      {...props}
    >
      <g
        stroke="var(--art-ink)"
        strokeWidth={(Number(strokeWidth) * 100) / (Number(width) || 100)}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Symbol name={name} />
      </g>
    </svg>
  );
}

function Symbol({ name }: { name: string }) {
  switch (name) {
    // New in the extension, in the website's matte style.
    case "phone":
      return (
        <>
          <rect
            x="27"
            y="6"
            width="46"
            height="88"
            rx="9"
            fill="var(--art-paper)"
          />
          <rect
            x="33"
            y="17"
            width="34"
            height="58"
            rx="4"
            fill="var(--art-secondary)"
          />
          <path d="M44 11h12M47 84h6" fill="none" />
          <path d="M39 31h22M39 41h16M39 51h19" fill="none" />
          <circle cx="70" cy="70" r="15" fill="var(--art-accent)" />
          <path d="m63 70 5 5 9-10" fill="none" />
        </>
      );
    case "empty-list":
      return (
        <>
          <rect
            x="17"
            y="10"
            width="66"
            height="80"
            rx="9"
            fill="var(--art-paper)"
          />
          <path d="M17 28h66" fill="none" />
          <circle cx="27" cy="19" r="3" fill="var(--art-secondary)" />
          <path
            d="M29 44h42M29 58h42M29 72h26"
            fill="none"
            strokeDasharray="4 7"
          />
          <circle cx="76" cy="78" r="13" fill="var(--art-accent)" />
          <path d="M71 78h10" fill="none" />
        </>
      );
    case "click":
      return (
        <>
          <path
            d="M38 51V20a7 7 0 0 1 14 0v26-9a7 7 0 0 1 14 0v12-5a7 7 0 0 1 14 0v13c0 19-7 27-21 27H48c-9 0-14-5-20-12L15 57c-5-7 3-14 9-9l14 12"
            fill="var(--art-secondary)"
          />
          <path d="M53 61v8m14-8v8" fill="none" />
        </>
      );
    case "human":
      return (
        <>
          <path
            d="M16 91c0-19 12-30 34-30s34 11 34 30"
            fill="var(--art-secondary)"
          />
          <path d="M39 57v13l11 9 11-9V57" fill="var(--art-paper)" />
          <path
            d="M26 36c0-33 48-33 48 0v10c0 18-10 23-24 23S26 64 26 46Z"
            fill="var(--art-paper)"
          />
          <path
            d="M25 35c-2-21 7-27 25-27 19 0 26 13 24 29-12 1-22-7-27-16-3 10-12 15-22 14Z"
            fill="var(--art-ink)"
          />
          <path d="M40 40v3m20-3v3m-17 11q7 5 14 0" fill="none" />
        </>
      );
    case "human-long":
      return (
        <>
          <path
            d="M22 62V36c0-21 12-29 28-29s28 8 28 29v26q-7 4-13 0H35q-6 4-13 0Z"
            fill="var(--art-ink)"
          />
          <path
            d="M16 91c0-19 12-30 34-30s34 11 34 30"
            fill="var(--art-paper)"
          />
          <path d="M39 57v13l11 9 11-9V57" fill="var(--art-paper)" />
          <path
            d="M27 38c0-30 46-30 46 0v8c0 17-9 23-23 23S27 63 27 46Z"
            fill="var(--art-paper)"
          />
          <path
            d="M26 36c7-2 16-8 21-18 5 10 15 16 27 18-1-16-10-24-24-24S26 20 26 36Z"
            fill="var(--art-ink)"
          />
          <path d="M40 43v3m20-3v3m-17 11q7 5 14 0" fill="none" />
        </>
      );
    case "thumbs-up":
      return (
        <>
          <path
            d="M35 43 48 16c3-8 14-7 14 2v17h18c8 0 10 7 8 14L78 79c-2 6-6 9-12 9H35Z"
            fill="var(--art-paper)"
          />
          <rect
            x="13"
            y="43"
            width="22"
            height="45"
            rx="5"
            fill="var(--art-secondary)"
          />
        </>
      );
    case "flower":
      return (
        <>
          <path d="M29 67h42l-6 26H35Z" fill="var(--art-paper)" />
          <path d="M50 69V28" fill="none" />
          <path
            d="M50 57C30 59 17 47 19 30c20-2 32 8 31 27ZM50 44c1-20 12-30 29-28 1 18-10 30-29 28Z"
            fill="var(--art-secondary)"
          />
          <circle cx="50" cy="20" r="12" fill="var(--art-accent)" />
        </>
      );
    case "gift":
      return (
        <>
          <rect
            x="16"
            y="39"
            width="68"
            height="49"
            rx="6"
            fill="var(--art-secondary)"
          />
          <rect
            x="10"
            y="29"
            width="80"
            height="20"
            rx="5"
            fill="var(--art-paper)"
          />
          <path
            d="M45 30v58h11V30M50 29C15 31 22 6 34 13c8 5 16 16 16 16Zm0 0C85 31 78 6 66 13c-8 5-16 16-16 16Z"
            fill="var(--art-accent)"
          />
        </>
      );
    case "letter-badge":
    case "message":
      return (
        <>
          <rect
            x="11"
            y="23"
            width="78"
            height="56"
            rx="8"
            fill="var(--art-paper)"
          />
          <path d="m14 27 36 27 36-27M14 75l25-25m22 0 25 25" fill="none" />
        </>
      );
    case "eye":
      return (
        <>
          <path d="M8 50q42-49 84 0Q50 99 8 50Z" fill="var(--art-paper)" />
          <circle cx="50" cy="50" r="18" fill="var(--art-secondary)" />
          <circle cx="50" cy="50" r="7" fill="var(--art-ink)" stroke="none" />
        </>
      );
    case "question-badge":
      return (
        <>
          <path d="M17 15h66v58H48L29 88V73H17Z" fill="var(--art-paper)" />
          <path d="M39 34c0-17 26-17 26 0 0 9-15 10-15 18m0 10v1" fill="none" />
        </>
      );
    case "stop-badge":
    case "invisible-badge":
      return (
        <>
          <circle cx="50" cy="50" r="35" fill="var(--art-paper)" />
          <path d="m34 34 32 32m0-32L34 66" fill="none" />
        </>
      );
    case "shining-smile-badge":
      return (
        <>
          <circle cx="50" cy="50" r="35" fill="var(--art-accent)" />
          <path d="M38 38v4m24-4v4M33 55q17 23 34 0" fill="none" />
        </>
      );
    default:
      return (
        <>
          <circle cx="50" cy="50" r="35" fill="var(--art-secondary)" />
          <path d="m31 49 13 14 25-29" fill="none" />
        </>
      );
  }
}
