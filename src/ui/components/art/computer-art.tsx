// Ported from the Swash website (src/components/hero-art/computer-art.tsx) so the
// dashboard shares its illustration family (owner request, 2026-11-30).
import type { SVGProps } from "react";

/** The screen coordinates are shared with the animated browsing scene. */
export function ComputerShell() {
  return (
    <g
      stroke="var(--art-ink)"
      strokeWidth="4.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        d="M168 72h351q18 0 18 18v245q0 19-18 19H168Z"
        fill="var(--art-shadow)"
      />
      <rect
        x="157"
        y="61"
        width="353"
        height="282"
        rx="24"
        fill="var(--art-secondary)"
      />
      <rect
        x="209"
        y="96"
        width="264"
        height="231"
        rx="16"
        fill="var(--art-paper)"
      />
      <rect
        x="225"
        y="112"
        width="231"
        height="202"
        rx="12"
        fill="var(--art-ink)"
      />
      <circle cx="181" cy="311" r="9" fill="var(--art-accent)" />
      <path d="M285 343v43h106v-43" fill="var(--art-shadow)" />
      <rect
        x="238"
        y="382"
        width="201"
        height="19"
        rx="9.5"
        fill="var(--art-secondary)"
      />
      <path d="M126 415h389l41 57H91Z" fill="var(--art-paper)" />
      <path d="M91 472h465v15H91Z" fill="var(--art-shadow)" />
      <g fill="none">
        <path d="M144 431h350M130 448h376M201 462h227" />
        {[177, 219, 261, 303, 345, 387, 429, 471].map((x) => (
          <path key={x} d={`M${x} 420v29`} />
        ))}
      </g>
      <rect
        x="583"
        y="407"
        width="52"
        height="73"
        rx="26"
        fill="var(--art-secondary)"
      />
      <path d="M609 409v24M122 500h524" fill="none" />
    </g>
  );
}

export function ComputerArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 764 547" aria-hidden="true" focusable="false" {...props}>
      <ComputerShell />
      <image
        // The website path (/static/...) does not exist in the extension.
        href="/images/icons/swash.svg"
        x="290"
        y="159"
        width="100"
        height="100"
        style={{ filter: "brightness(0) invert(1)" }}
      />
    </svg>
  );
}
