// Scenes in the Swash website's matte style (ported family, owner request
// 2026-11-30). Every scene is drawn at one level, the level of the website's
// invite artwork (ADR 0030): one main object, one yellow status chip, one
// supporting prop, motion or dashed marks and a ground shadow. No text.
import { ReactNode } from "react";

import { ComputerArt } from "./computer-art";
import { Illustration } from "./illustration-symbol";
import InviteFriendsArt from "./invite-friends.svg?react";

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
  | "empty"
  // Earn more's Offers and Mobile app cards.
  | "offers"
  | "app";

const PAPER = "var(--art-paper)";
const MINT = "var(--art-secondary)";
const YELLOW = "var(--art-accent)";
const INK = "var(--art-ink)";
// Dashed links, sparks and motion marks, as in the invite artwork; light on a
// dark surface.
const MUTED = "var(--art-mark)";

// The yellow status chip: a done or earned mark.
function Chip({ x, y, r = 28 }: { x: number; y: number; r?: number }) {
  const s = r / 28;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={YELLOW} />
      <path
        d={`m${x - 12 * s} ${y + 1 * s} ${9 * s} ${9 * s} ${16 * s} ${-18 * s}`}
        fill={"none"}
        strokeWidth={3.5}
      />
    </>
  );
}

function Spark({ x, y, size = 16 }: { x: number; y: number; size?: number }) {
  const h = size / 2;
  return (
    <path
      d={`M${x} ${y - h}v${size}M${x - h} ${y}h${size}`}
      fill={"none"}
      stroke={MUTED}
    />
  );
}

function Dash({ d }: { d: string }) {
  return <path d={d} fill={"none"} stroke={MUTED} strokeDasharray={"5 7"} />;
}

const Scenes: Record<Exclude<SupportingScene, "friends">, () => ReactNode> = {
  // Offers, a finished sign-up, the upgrade: a wallet that receives a gift.
  earn: () => (
    <>
      <Dash d={"M118 160q-6 40 26 54"} />
      <rect x={150} y={96} width={220} height={150} rx={22} fill={PAPER} />
      <path d={"M176 124h80M176 142h52"} fill={"none"} />
      <Illustration name={"gift"} x={262} y={36} width={130} height={130} />
      <path d={"M120 168h290v104q0 24-24 24H144q-24 0-24-24Z"} fill={MINT} />
      <path d={"M146 200h90"} fill={"none"} />
      <rect x={346} y={208} width={84} height={50} rx={16} fill={PAPER} />
      <circle cx={368} cy={233} r={5} fill={INK} />
      <circle cx={100} cy={126} r={32} fill={YELLOW} />
      <circle cx={100} cy={126} r={19} fill={"none"} />
      <path d={"M100 117v18"} fill={"none"} />
      <Spark x={424} y={74} size={18} />
      <Spark x={452} y={118} size={10} />
    </>
  ),

  // Earn more, Offers: daily tasks ticked off and paid in coins.
  offers: () => (
    <>
      <rect x={96} y={78} width={188} height={222} rx={22} fill={PAPER} />
      <rect x={150} y={62} width={80} height={32} rx={12} fill={MINT} />
      <path d={"M176 78h28"} fill={"none"} />
      {[128, 180, 232].map((y, row) => (
        <g key={y}>
          <rect
            x={120}
            y={y - 16}
            width={32}
            height={32}
            rx={9}
            fill={row < 2 ? YELLOW : PAPER}
          />
          {row < 2 ? (
            <path d={`m128 ${y} 6 6 12-13`} fill={"none"} strokeWidth={3} />
          ) : null}
          <path d={`M168 ${y - 6}h86`} fill={"none"} />
          <path
            d={`M168 ${y + 8}h56`}
            fill={"none"}
            stroke={row < 2 ? undefined : MUTED}
            strokeDasharray={row < 2 ? undefined : "5 7"}
          />
        </g>
      ))}
      <rect x={316} y={72} width={104} height={86} rx={16} fill={MINT} />
      <path d={"M316 100h104M344 60v22M392 60v22"} fill={"none"} />
      <path d={"M336 122h18M362 122h18M388 122h12M336 140h18"} fill={"none"} />
      <Dash d={"M288 214q40-6 52 16"} />
      {[268, 250, 232].map((y) => (
        <g key={y}>
          <path d={`M332 ${y}v16a46 14 0 0 0 92 0v-16`} fill={YELLOW} />
          <ellipse cx={378} cy={y} rx={46} ry={14} fill={YELLOW} />
        </g>
      ))}
      <ellipse cx={378} cy={232} rx={26} ry={7} fill={"none"} />
      <Spark x={456} y={196} size={16} />
      <Spark x={448} y={92} size={10} />
    </>
  ),

  // Earn more, Mobile app: earnings on the phone, on the go.
  app: () => (
    <>
      <path d={"M66 138h40M54 162h44M72 186h26"} fill={"none"} stroke={MUTED} />
      <circle cx={140} cy={126} r={26} fill={YELLOW} />
      <circle cx={140} cy={126} r={15} fill={"none"} />
      <path d={"M140 119v14"} fill={"none"} />
      <rect x={190} y={40} width={138} height={262} rx={24} fill={PAPER} />
      <rect x={206} y={72} width={106} height={196} rx={12} fill={MINT} />
      <path d={"M242 56h34M250 284h18"} fill={"none"} />
      <rect x={218} y={86} width={82} height={56} rx={10} fill={PAPER} />
      <circle cx={238} cy={114} r={10} fill={YELLOW} />
      <path d={"M256 106h32M256 122h22"} fill={"none"} />
      <rect x={222} y={214} width={16} height={36} rx={4} fill={PAPER} />
      <rect x={246} y={192} width={16} height={58} rx={4} fill={PAPER} />
      <rect x={270} y={168} width={16} height={82} rx={4} fill={YELLOW} />
      <path d={"M218 250h82"} fill={"none"} />
      <Dash d={"M394 200q-18 40-62 46"} />
      <path
        d={"M412 210s-40-40-40-72a40 40 0 0 1 80 0c0 32-40 72-40 72Z"}
        fill={MINT}
      />
      <circle cx={412} cy={138} r={14} fill={PAPER} />
      <Spark x={460} y={240} size={14} />
      <Spark x={370} y={70} size={10} />
    </>
  ),

  // Ads: a page with an ad, a click on it and the reward.
  advertise: () => (
    <>
      <rect x={68} y={64} width={330} height={230} rx={20} fill={PAPER} />
      <path d={"M68 100h330"} fill={"none"} />
      <circle cx={89} cy={82} r={4} fill={MINT} />
      <path d={"M112 82h70M92 128h130M92 144h92"} fill={"none"} />
      <rect x={92} y={170} width={184} height={100} rx={12} fill={MINT} />
      <path d={"M108 250l34-40 30 26 34-18 52 32"} fill={"none"} />
      <rect x={294} y={118} width={84} height={152} rx={12} fill={YELLOW} />
      <path d={"m309 206 18-28 16 16 16-11"} fill={"none"} />
      <path
        d={"M346 222v52l13-12 11 24 11-5-11-23 18-2Z"}
        fill={PAPER}
        strokeWidth={2.5}
      />
      <Dash d={"M384 128q36-4 38-26"} />
      <Chip x={448} y={78} r={30} />
      <Spark x={456} y={180} size={14} />
      <path d={"M412 236l16-6M414 260l18 2"} fill={"none"} stroke={MUTED} />
    </>
  ),

  // Profile and sign-in: a person's card, their answers and a done mark.
  human: () => (
    <>
      <Dash d={"M120 230v30q0 16 16 16h46"} />
      <rect x={70} y={146} width={104} height={84} rx={18} fill={MINT} />
      <path d={"M88 172h56M88 188h68M88 204h40"} fill={"none"} />
      <rect x={186} y={58} width={176} height={236} rx={24} fill={PAPER} />
      <path d={"M208 84h60"} fill={"none"} />
      <Illustration name={"human"} x={199} y={118} width={150} height={150} />
      <Chip x={358} y={74} />
      <Spark x={420} y={156} size={16} />
      <Spark x={444} y={206} size={10} />
    </>
  ),

  // Privacy and the human check: the computer and a guarding shield.
  browser: () => (
    <>
      <ComputerArt x={46} y={40} width={364} height={261} />
      <Dash d={"M384 196q30-6 34-34"} />
      <path
        d={"M434 74l40 15v31c0 27-18 46-40 54-22-8-40-27-40-54V89Z"}
        fill={YELLOW}
      />
      <path d={"m418 122 11 11 21-23"} fill={"none"} strokeWidth={3.5} />
      <Spark x={470} y={236} size={14} />
    </>
  ),

  // Email steps: a letter coming out of an envelope.
  message: () => (
    <>
      <path d={"M60 150h44M74 174h48M60 198h32"} fill={"none"} stroke={MUTED} />
      <rect x={140} y={150} width={262} height={140} rx={20} fill={PAPER} />
      <rect x={194} y={70} width={154} height={124} rx={12} fill={PAPER} />
      <path d={"M216 98h86M216 116h108M216 134h62"} fill={"none"} />
      <path
        d={"M140 158l131 82 131-82v112q0 20-20 20H160q-20 0-20-20Z"}
        fill={MINT}
      />
      <Chip x={392} y={110} />
      <Spark x={446} y={204} size={16} />
    </>
  ),

  // Restore and account notices: a backup file, restored and safe.
  support: () => (
    <>
      <Dash d={"M118 166v62q0 16 16 16h18"} />
      <circle cx={118} cy={130} r={34} fill={MINT} />
      <path d={"M104 132a14 14 0 1 0 5-12M103 112v9h9"} fill={"none"} />
      <path
        d={"M170 64h118l52 52v162q0 18-18 18H170q-18 0-18-18V82q0-18 18-18Z"}
        fill={PAPER}
      />
      <path d={"M288 64v34q0 18 18 18h34"} fill={"none"} />
      <path d={"M178 150h118M178 172h94M178 194h108"} fill={"none"} />
      <Chip x={338} y={262} />
      <Spark x={404} y={98} size={16} />
      <Spark x={428} y={146} size={10} />
    </>
  ),

  // Mobile app and phone steps: a phone, a note and the reward.
  mobile: () => (
    <>
      <Dash d={"M136 162q0 48 58 60"} />
      <rect x={86} y={102} width={104} height={58} rx={18} fill={PAPER} />
      <path d={"M104 124h58M104 140h36"} fill={"none"} />
      <rect x={198} y={44} width={126} height={252} rx={22} fill={PAPER} />
      <rect x={214} y={74} width={94} height={178} rx={10} fill={MINT} />
      <path d={"M246 58h30M252 276h18M228 98h56M228 116h38"} fill={"none"} />
      <rect x={226} y={142} width={70} height={44} rx={10} fill={PAPER} />
      <path d={"M238 158h40M238 172h24"} fill={"none"} />
      <Chip x={326} y={234} r={30} />
      <Spark x={384} y={90} size={16} />
      <Spark x={408} y={136} size={10} />
    </>
  ),

  // Empty history: an empty list and a search.
  empty: () => (
    <>
      <Dash d={"M112 150q-4 70 38 82"} />
      <Spark x={110} y={112} size={16} />
      <rect x={150} y={62} width={220} height={228} rx={22} fill={PAPER} />
      <path d={"M172 90h70"} fill={"none"} />
      <path
        d={"M172 130h176M172 170h176M172 210h120"}
        fill={"none"}
        stroke={MUTED}
        strokeDasharray={"5 7"}
      />
      <path d={"M376 262l10-10 36 36-10 10Z"} fill={PAPER} />
      <circle cx={354} cy={238} r={36} fill={YELLOW} />
      <circle cx={354} cy={238} r={21} fill={PAPER} />
      <Spark x={430} y={120} size={10} />
    </>
  ),

  // Donations: a growing plant and a done mark.
  donate: () => (
    <>
      <Dash d={"M176 168q-50 10-50 60"} />
      <path d={"M120 301V134q0-69 83-69t83 69v167Z"} fill={PAPER} />
      <Illustration name={"flower"} x={179} y={85} width={224} height={224} />
      <Chip x={146} y={128} />
      <Spark x={410} y={96} size={16} />
      <Spark x={436} y={140} size={10} />
    </>
  ),
};

export function SupportingArt({
  scene,
  className,
}: {
  scene: SupportingScene;
  className?: string;
}) {
  // Invite friends uses the website's invite artwork, unchanged.
  if (scene === "friends")
    return (
      <InviteFriendsArt
        className={className}
        aria-hidden={true}
        focusable={"false"}
      />
    );
  const Scene = Scenes[scene];
  return (
    <svg
      className={className}
      viewBox="0 0 520 360"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse
        cx="260"
        cy="309"
        rx="176"
        ry="9"
        fill="var(--art-shadow)"
        opacity=".2"
      />
      <g
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Scene />
      </g>
    </svg>
  );
}
