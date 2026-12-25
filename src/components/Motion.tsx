"use client";

import { usePathname } from "next/navigation";
import { domAnimation, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRef, useState } from "react";
import { pageCarries, useBurst, useCountUp, usePageEnter, useReducedMotion, useReveal, useRiseIn, useSharedArrival } from "@/lib/motion";
import { DURATION, EASE_OUT, NEXT_SHIFT, SPRING } from "@/lib/motionTokens";

// What moves, as components: the GSAP hooks in src/lib/motion.ts, and everything on Motion (the only file that imports
// its components). Remount (key) one to play it again. Rules for both are in motion.ts.

interface Wrap {
  children: React.ReactNode;
  className?: string;
}

/** The page column (root layout): each navigation slides the new screen in. Clipped sideways so nothing scrolls. */
export function PageMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  usePageEnter(ref, usePathname());
  return (
    // Features load with the page, not on demand: a question must never wait, unseen, for a script.
    <LazyMotion features={domAnimation} strict>
      <div className="flex flex-1 flex-col overflow-x-clip">
        <div ref={ref} className="mx-auto flex w-full max-w-xl flex-1 flex-col">
          {children}
        </div>
      </div>
    </LazyMotion>
  );
}

/** The next question or case comes in from the right. `still`: already carried in by something around it. */
export function StepEnter({ children, className = "flex flex-col gap-4", still = false }: Wrap & { still?: boolean }) {
  const reduced = useReducedMotion();
  const [carried] = useState(pageCarries);
  return (
    <m.div
      className={className}
      initial={still || carried || reduced ? false : { opacity: 0, x: NEXT_SHIFT }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: DURATION.next, ease: EASE_OUT }}
    >
      {children}
    </m.div>
  );
}

/**
 * The explanation card opens downward from under the answers. Its space is there from the first frame, so the button
 * below never moves: the card slides down inside a clip while its text slides up by as much, which keeps the text still.
 */
export function AnswerReveal({ right, children }: { right: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const transition = { duration: DURATION.feedback, ease: EASE_OUT };
  return (
    <div data-steady className="overflow-hidden rounded-2xl">
      <m.div
        className={`overflow-hidden rounded-2xl border bg-surface ${right ? "border-primary" : "border-danger"}`}
        initial={reduced ? false : { y: "-100%" }}
        animate={{ y: "0%" }}
        transition={transition}
      >
        <m.div className="px-4 py-3" initial={reduced ? false : { y: "100%" }} animate={{ y: "0%" }} transition={transition}>
          <p className={`font-semibold ${right ? "text-primary" : "text-danger"}`}>{right ? "Correct." : "Not quite."}</p>
          <p className="mt-1 leading-snug text-ink">{children}</p>
        </m.div>
      </m.div>
    </div>
  );
}

/** The mark on a graded answer pops. `delay`: the key's, after a miss. */
export function Badge({ children, className, delay = 0 }: Wrap & { delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <m.span aria-hidden className={className} initial={reduced ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING.badge, delay }}>
      {children}
    </m.span>
  );
}

/** A bar's fill springs from what it shows now to `value` (0 to 1). Square end: scaling would squash a round one. */
export function BarFill({ value }: { value: number }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      className="h-full origin-left bg-primary"
      initial={reduced ? false : { scaleX: 0 }}
      animate={{ scaleX: value }}
      transition={reduced ? { duration: 0 } : SPRING.bar}
    />
  );
}

/** Where a Home card lands when it opens `path` (see departFrom in HomeScreen). */
export function SharedTarget({ path, children, className }: Wrap & { path: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useSharedArrival(ref, path);
  return (
    <div ref={ref} data-shared-target={path} className={className}>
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

const PIECES = ["bg-primary", "bg-ink", "bg-accent", "bg-sky"];

/** One small toss of confetti. Put it in a relative parent. Decorative, and invisible under reduced motion. */
export function Celebration() {
  const ref = useRef<HTMLDivElement>(null);
  useBurst(ref);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-1/2 top-20">
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} className={`absolute rounded-sm opacity-0 ${i % 3 === 0 ? "h-2 w-2" : "h-1.5 w-3"} ${PIECES[i % PIECES.length]}`} />
      ))}
    </div>
  );
}
