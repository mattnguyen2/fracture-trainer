"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  useBadgePop,
  useBarFill,
  useBurst,
  useCountUp,
  useOpening,
  usePageEnter,
  useReveal,
  useRiseIn,
  useSharedArrival,
  useSlideUp,
  useStepEnter,
} from "@/lib/motion";

// What moves, as components around the hooks in src/lib/motion.ts, which has the rules. Remount (key) one to play it again.

interface Wrap {
  children: React.ReactNode;
  className?: string;
}

/** The page column (root layout): each navigation slides the new screen in. Clipped sideways so nothing scrolls. */
export function PageMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  usePageEnter(ref, usePathname());
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <div ref={ref} className="mx-auto flex w-full max-w-xl flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}

/** The next question or case comes in from the right. `still`: already carried in by something around it. */
export function StepEnter({ children, className = "flex flex-col gap-4", still = false }: Wrap & { still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useStepEnter(ref, still);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Comes up from below. Key it by what it shows, so a new pick plays it again. */
export function SlideUp({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useSlideUp(ref);
  return <div ref={ref}>{children}</div>;
}

/**
 * The explanation card opens downward from under the answers. Its space is there from the first frame, so the button
 * below never moves.
 */
export function AnswerReveal({ right, children }: { right: boolean; children: React.ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  useOpening(card, text);
  return (
    <div data-steady className="overflow-hidden rounded-card">
      <div ref={card} className={`overflow-hidden rounded-card border bg-surface ${right ? "border-correct" : "border-danger"}`}>
        <div ref={text} className="px-4 py-3">
          <p className={`font-semibold ${right ? "text-correct" : "text-danger"}`}>{right ? "Correct." : "Not quite."}</p>
          <p className="mt-1 leading-snug text-ink">{children}</p>
        </div>
      </div>
    </div>
  );
}

/** The mark on a graded answer pops. `delay`: the key's, after a miss. */
export function Badge({ children, className, delay = 0 }: Wrap & { delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useBadgePop(ref, delay);
  return (
    <span ref={ref} aria-hidden className={className}>
      {children}
    </span>
  );
}

/** A bar's fill, `value` from 0 to 1. Square end: scaling would squash a round one. `tone`: its color class. */
export function BarFill({ value, tone }: { value: number; tone: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useBarFill(ref, value);
  return <div ref={ref} className={`h-full origin-left transform-[scaleX(var(--fill))] ${tone}`} style={{ "--fill": value } as React.CSSProperties} />;
}

/** Where a Home card lands when it opens `path` (see departFrom in HomeScreen). */
export function SharedTarget({ path, children, className }: Wrap & { path: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useSharedArrival(ref, path);
  return (
    <div ref={ref} data-shared-target={path} className={`origin-top-left ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** Children rise in one after another. Films on question screens stay still (data-steady). */
export function RiseIn({ children, className = "flex flex-col gap-4" }: Wrap) {
  const ref = useRef<HTMLDivElement>(null);
  useRiseIn(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** The teaching reveal: cards marked data-flip turn over, the rest rises in. */
export function RevealStage({ children, shake = false }: { children: React.ReactNode; shake?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, shake);
  return (
    <div ref={ref} className="flex flex-col gap-4">
      {children}
    </div>
  );
}

export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useCountUp(ref, value);
  return (
    // As wide as the final number from the start, so what follows it does not shuffle along.
    <span ref={ref} className="inline-block text-right tabular-nums" style={{ minWidth: `${String(value).length}ch` }}>
      {value}
    </span>
  );
}

const PIECES = ["bg-correct", "bg-ink", "bg-accent", "bg-sky"];

/** One small toss of confetti. Put it in a relative parent. Decorative, and invisible under reduced motion. */
export function Celebration() {
  const ref = useRef<HTMLDivElement>(null);
  useBurst(ref);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-1/2 top-20">
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} className={`absolute rounded-tag opacity-0 ${i % 3 === 0 ? "h-2 w-2" : "h-1.5 w-3"} ${PIECES[i % PIECES.length]}`} />
      ))}
    </div>
  );
}
