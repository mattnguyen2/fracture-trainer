"use client";

import { useRef } from "react";
import type { BroPose, BroReaction } from "@/lib/mascot";
import { useBroEntrance, useRestOffscreen } from "@/lib/motion";

/**
 * The FractureWise mascot: a blocky ortho bro drawn as inline SVG (no image file,
 * works offline). Decorative: hidden from screen readers and never takes taps, so it can sit
 * next to anything without blocking an answer. Animations are CSS (globals.css, "bro-"): each
 * pose loops while on screen. A change of state drops in and bounces (src/lib/motion.ts). Everything
 * switches off under prefers-reduced-motion.
 */

const SKIN = "#f0c08f";
const NAVY = "#2a4190";
const NAVY_DARK = "#1d2f6e";
const LINE = "#0b0f1e";
const BONE = "#f4efe0";

const stroke = { stroke: LINE, strokeWidth: 1.6, strokeLinejoin: "round" as const };

function Bone({ x, y, w, h = 4, r = 3 }: { x: number; y: number; w: number; h?: number; r?: number }) {
  return (
    <g fill={BONE} {...stroke}>
      <circle cx={x} cy={y - h / 2} r={r} />
      <circle cx={x} cy={y + h / 2} r={r} />
      <circle cx={x + w} cy={y - h / 2} r={r} />
      <circle cx={x + w} cy={y + h / 2} r={r} />
      <rect x={x} y={y - h / 2} width={w} height={h} stroke="none" />
      <path d={`M${x} ${y - h / 2}H${x + w}M${x} ${y + h / 2}H${x + w}`} fill="none" />
    </g>
  );
}

function Flame({ x }: { x: number }) {
  return (
    <g className="bro-flame">
      <path
        d={`M${x} 112c-13 0-18-11-13-23 3-8 9-12 8-22 8 6 10 12 10 18 3-4 3-9 1-13 9 8 12 18 9 27-3 8-8 13-15 13z`}
        fill="#f97316"
        {...stroke}
      />
      <path d={`M${x} 107c-6 0-8-5-6-11 2-4 4-6 4-11 4 4 6 8 5 13-1 5-1 9-3 9z`} fill="#fde047" />
    </g>
  );
}

function Head({ hidden }: { hidden?: boolean }) {
  return (
    <g>
      {/* backwards cap: brim sticks out the back, snapback opening on the forehead */}
      <rect x={72} y={13} width={13} height={4.5} rx={1.5} fill="#111" {...stroke} />
      <rect x={44} y={14} width={32} height={30} rx={2} fill={SKIN} {...stroke} />
      <path d="M42.5 21v-6c0-5 4-8 9-8h17c5 0 9 3 9 8v6z" fill="#111" {...stroke} />
      <rect x={55} y={17.5} width={10} height={4} rx={2} fill={SKIN} stroke="#111" strokeWidth={1} />
      {!hidden && (
        <g fill={LINE}>
          <rect x={51.5} y={27} width={4} height={4} />
          <rect x={64.5} y={27} width={4} height={4} />
        </g>
      )}
      <rect x={55} y={37} width={10} height={1.8} fill={LINE} />
    </g>
  );
}

/** Big shoulder caps (short sleeves) over the top of each arm. */
function Sleeve({ side }: { side: "l" | "r" }) {
  return <rect x={side === "l" ? 18 : 78} y={44} width={24} height={15} rx={5} fill={NAVY} {...stroke} />;
}

/** Arm on the hip (character's left, viewer's right). */
function HipArm() {
  return (
    <g fill={SKIN} {...stroke}>
      <rect x={86} y={52} width={25} height={29} rx={11} />
      <rect x={84} y={72} width={14} height={21} rx={6} transform="rotate(42 91 76)" />
      <rect x={73} y={86} width={15} height={12} rx={4} />
      <Sleeve side="r" />
    </g>
  );
}

function Fist({ x, y, w = 16, h = 13, lines = "h" }: { x: number; y: number; w?: number; h?: number; lines?: "h" | "v" }) {
  const d =
    lines === "h"
      ? `M${x + 3} ${y + h * 0.35}h${w - 6}M${x + 3} ${y + h * 0.65}h${w - 6}`
      : [0.3, 0.55, 0.8].map((f) => `M${x + w * f} ${y + 2}v${h - 4}`).join("");
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} />
      <path d={d} fill="none" strokeWidth={1} />
    </g>
  );
}

/** Both arms up, elbows out: overhead press (with bone) or cheering (jump). */
function ArmsUp({ bone }: { bone: boolean }) {
  return (
    <>
      <g fill={SKIN} {...stroke}>
        <rect x={4} y={41} width={36} height={21} rx={9} />
        <ellipse cx={20} cy={42} rx={13} ry={10} />
        <rect x={80} y={41} width={36} height={21} rx={9} />
        <ellipse cx={100} cy={42} rx={13} ry={10} />
      </g>
      <g className="bro-press" fill={SKIN} {...stroke}>
        <rect x={3} y={14} width={15} height={36} rx={6} />
        <rect x={102} y={14} width={15} height={36} rx={6} />
        {bone && <Bone x={-4} y={9} w={128} h={6} r={5.5} />}
        <Fist x={1} y={2} w={19} h={15} lines="v" />
        <Fist x={100} y={2} w={19} h={15} lines="v" />
      </g>
      <Sleeve side="l" />
      <Sleeve side="r" />
    </>
  );
}

function Arms({ pose }: { pose: BroPose }) {
  switch (pose) {
    case "press":
      return <ArmsUp bone />;
    case "jump":
      return <ArmsUp bone={false} />;
    case "thumbs":
      return (
        <>
          <HipArm />
          <g fill={SKIN} {...stroke}>
            <rect x={9} y={52} width={25} height={29} rx={11} />
            <rect x={8} y={70} width={22} height={15} rx={6} />
            <rect x={4} y={47} width={9} height={21} rx={4.5} transform="rotate(-12 8 60)" />
            <Fist x={2} y={62} w={19} h={21} lines="h" />
            <Sleeve side="l" />
          </g>
        </>
      );
    case "facepalm":
      return (
        <>
          <HipArm />
          <g fill={SKIN} {...stroke}>
            <rect x={9} y={51} width={25} height={29} rx={11} />
            <rect x={20} y={30} width={14} height={46} rx={6} transform="rotate(40 27 53)" />
            <Fist x={40} y={21} w={31} h={15} lines="v" />
            <Sleeve side="l" />
          </g>
        </>
      );
    case "deadlift":
      return (
        <g className="bro-lift">
          <g fill={SKIN} {...stroke}>
            <rect x={14} y={51} width={25} height={29} rx={11} />
            <rect x={81} y={51} width={25} height={29} rx={11} />
            <rect x={21} y={73} width={14} height={20} rx={6} />
            <rect x={85} y={73} width={14} height={20} rx={6} />
            <Sleeve side="l" />
            <Sleeve side="r" />
          </g>
          <Bone x={10} y={95} w={100} h={7} r={5.5} />
          <g fill={SKIN} {...stroke}>
            <Fist x={20} y={89} w={16} h={12} lines="v" />
            <Fist x={84} y={89} w={16} h={12} lines="v" />
          </g>
        </g>
      );
  }
}

const ANIM: Record<BroPose, string> = {
  press: "bro-anim-press",
  thumbs: "bro-anim-bounce",
  jump: "bro-anim-jump",
  facepalm: "bro-anim-shake",
  deadlift: "bro-anim-lift",
};

export function BroFigure({
  pose,
  hard = false,
  height = 88,
  className = "",
}: {
  pose: BroPose;
  hard?: boolean;
  height?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 140"
      width={Math.round((height * 120) / 140)}
      height={height}
      className={`bro ${ANIM[pose]}${hard ? " bro-hard" : ""} overflow-visible ${className}`}
      aria-hidden
      focusable="false"
    >
      {pose === "deadlift" && (
        <>
          <Flame x={9} />
          <Flame x={111} />
        </>
      )}
      {/* legs and shoes */}
      <g {...stroke}>
        <rect x={40} y={90} width={18} height={36} fill={NAVY_DARK} />
        <rect x={62} y={90} width={18} height={36} fill={NAVY_DARK} />
        <rect x={35} y={124} width={25} height={9} rx={2.5} fill="#151515" />
        <rect x={60} y={124} width={25} height={9} rx={2.5} fill="#151515" />
        <path d="M36 131h23M61 131h23" stroke="#e5e7eb" strokeWidth={2} />
      </g>
      {/* torso: scrubs top with V-neck */}
      <g className="bro-body">
        <path d="M32 47h56l-6 46H38z" fill={NAVY} {...stroke} />
        <path d="M52 48h16l-8 12z" fill={SKIN} {...stroke} />
        <rect x={54} y={43} width={12} height={6} fill={SKIN} {...stroke} />
        {/* stethoscope */}
        <path d="M51 48c-6 6-7 14-3 22M69 48c4 5 5 10 4 15" fill="none" stroke="#9ca3af" strokeWidth={2.4} strokeLinecap="round" />
        <circle cx={73} cy={66} r={3.6} fill="#d1d5db" {...stroke} />
        {(pose === "thumbs" || pose === "jump" || pose === "facepalm") && (
          <g transform="rotate(-50 47 88)">
            <Bone x={41} y={88} w={12} h={2.6} r={2} />
          </g>
        )}
      </g>
      <g className="bro-head">
        <Head hidden={pose === "facepalm"} />
        {pose === "facepalm" && <Arms pose="facepalm" />}
      </g>
      {pose !== "facepalm" && <Arms pose={pose} />}
    </svg>
  );
}

/** Mascot with a speech bubble. `size` is the figure height in px. */
export function Bro({ reaction, size = 88, className = "" }: { reaction: BroReaction; size?: number; className?: string }) {
  const state = reaction.pose + reaction.line;
  const ref = useRef<HTMLDivElement>(null);
  useBroEntrance(ref, state, reaction.pose);
  useRestOffscreen(ref);
  return (
    <div ref={ref} className={`pointer-events-none flex select-none items-center gap-3 ${className}`} aria-hidden data-bro={reaction.pose}>
      <div data-bro-figure className="origin-bottom shrink-0">
        <BroFigure key={state} pose={reaction.pose} hard={reaction.hard} height={size} />
      </div>
      <p data-bro-bubble className="bro-bubble relative origin-left rounded-card border-2 border-canvas bg-white px-3 py-1.5 text-base font-extrabold leading-tight text-canvas">
        {reaction.line}
      </p>
    </div>
  );
}
