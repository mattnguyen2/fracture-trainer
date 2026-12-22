"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useBurst, useCountUp, usePageEnter, useReveal, useRiseIn, useSharedArrival } from "@/lib/motion";

// Thin wrappers that put the hooks in src/lib/motion.ts on screen. Remount (key) one to play it again.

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

const PIECES = ["bg-amber-500", "bg-zinc-100", "bg-emerald-500", "bg-amber-300"];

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
