"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import {
  motionOK,
  useBadgePop,
  useBarFill,
  useBurst,
  useCountUp,
  usePageEnter,
  useReveal,
  useRiseIn,
  useSharedArrival,
  useSheet,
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
      <div ref={ref} className="mx-auto flex w-full max-w-xl flex-1 flex-col lg:max-w-[75rem]">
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
 * Keeps the answer just picked above a bar stuck to the bottom of the screen. Checked again when the window changes size,
 * because Safari's toolbar comes back after a tap low on the screen and lifts the bar, and once more in case a scroll was cut short.
 * A finger or wheel on the page ends it: from then on the learner decides what is in view.
 */
export function useKeepPickClear(bar: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = bar.current!;
    const clear = () => {
      const picked = el.parentElement!.querySelector("[data-option][aria-pressed=true]");
      if (!picked) return;
      const box = el.getBoundingClientRect();
      // Safari first reports a sticky box lower than it ends up, so work out where it sticks as well.
      const top = Math.min(box.top, window.innerHeight - parseFloat(getComputedStyle(el).bottom) - box.height);
      const over = picked.getBoundingClientRect().bottom + 12 - top;
      if (over > 0) window.scrollBy({ top: over, behavior: motionOK() ? "smooth" : "auto" });
    };
    const again = setTimeout(clear, 600);
    const stop = () => {
      clearTimeout(again);
      window.removeEventListener("resize", clear);
      window.removeEventListener("touchmove", moved);
      window.removeEventListener("wheel", moved);
    };
    const moved = (e: Event) => {
      if (!el.contains(e.target as Node)) stop(); // inside the bar only its own text scrolls
    };
    window.addEventListener("resize", clear);
    window.addEventListener("touchmove", moved, { passive: true });
    window.addEventListener("wheel", moved, { passive: true });
    clear();
    return stop;
  }, [bar]);
}

/**
 * What comes after an answer: right or wrong, the reason, and the one button that moves on, in thumb reach at the bottom of the
 * screen. It takes its own space after the answers and sticks while they scroll, so nothing under it is ever lost. Its parent
 * must hold the question too, or it has no room to stick. At most half the screen on a phone: a long reason scrolls inside it,
 * and the verdict and the button stay put. The floor is for a phone on its side.
 */
export function FeedbackSheet({ right, answer, children, action }: { right: boolean; /** The key, named after a miss. */ answer?: string; children: React.ReactNode; action: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  useSheet(ref);
  useKeepPickClear(place);
  return (
    <div ref={place} className="sticky bottom-0 z-10 -mx-gutter mt-1 overflow-hidden rounded-t-sheet lg:bottom-4 lg:mx-0 lg:rounded-sheet">
      <div
        ref={ref}
        role="status"
        data-sheet
        className={`flex max-h-[max(50svh,14rem)] flex-col rounded-t-sheet border-t-2 bg-surface px-gutter pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-h-[60svh] lg:rounded-sheet lg:border-2 lg:px-5 ${right ? "border-correct" : "border-danger"}`}
      >
        <p className={`flex shrink-0 items-center gap-2 text-lg font-bold ${right ? "text-correct" : "text-danger"}`}>
          <Icon name={right ? "check" : "x"} className="h-5 w-5 stroke-3" />
          {right ? "Correct." : "Not quite."}
        </p>
        <div className="mt-1 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain leading-snug *:shrink-0">
          {!right && answer && <p className="font-semibold">Answer: {answer}</p>}
          {children}
        </div>
        <div className="mt-4 flex shrink-0 flex-col">{action}</div>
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
