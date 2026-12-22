"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useSyncExternalStore, type RefObject } from "react";
import { clampView, FIT, TAP_SCALE, zoomAbout, type FilmView, type Point } from "./filmZoom";
import type { BroPose } from "./mascot";

gsap.registerPlugin(useGSAP);

/**
 * App motion (GSAP core only, no ScrollTrigger). House rules:
 * - opacity and transforms only, so nothing ever changes layout;
 * - nothing waits for an animation: no exit animations, and a button can be tapped while it fades in;
 * - nothing runs under prefers-reduced-motion, and content is then simply there;
 * - markup always holds the final state, and inline styles are cleared at the end.
 */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const CLEAR = "transform,opacity";
const CLEAR_ORIGIN = "transform,transformOrigin,opacity";

type Scope = RefObject<HTMLElement | null>;

/** For motion started by an event instead of a render. */
export const motionOK = () => window.matchMedia(MOTION_OK).matches;

const noStore = () => () => {};

/** True while hydrating server HTML, i.e. the reader can already see it: fading it in would flash. */
function useHydrating(): boolean {
  return useSyncExternalStore(noStore, () => false, () => true);
}

// ---------- Shared element: a Home card opening into its screen ----------

interface Departure {
  /** Path being opened; its SharedTarget has the same name. */
  to: string;
  card: DOMRect;
  /** The card's title, which flies to the screen's title. Without one, the whole target glides from the card. */
  title: DOMRect | null;
  at: number;
}
/** After this long the tap and the arrival no longer read as one movement, so the page just enters. */
const SHARED_MAX_MS = 1500;
let departure: Departure | null = null;

/** Call from the link's onClick. `card` is the surface that opens; [data-shared-title] inside it is its title. */
export function departFrom(card: Element, to: string) {
  departure = {
    to,
    card: card.getBoundingClientRect(),
    title: card.querySelector("[data-shared-title]")?.getBoundingClientRect() ?? null,
    at: performance.now(),
  };
}

function arrivingAt(path: string): Departure | null {
  return departure && departure.to === path && performance.now() - departure.at < SHARED_MAX_MS ? departure : null;
}

/** What an entrance may move: the shared element is left out, and anything holding it is replaced by its other contents. */
function besidesShared(els: Iterable<Element>): Element[] {
  if (!departure || !arrivingAt(departure.to)) return [...els];
  const target = `[data-shared-target="${departure.to}"]`;
  return [...els].flatMap((el) => (el.matches(target) ? [] : el.querySelector(target) ? besidesShared(el.children) : [el]));
}

/** The screen's end of the shared element: starts where the Home card (or its title) was and settles into place. */
export function useSharedArrival(scope: Scope, path: string) {
  useGSAP(
    () => {
      const from = arrivingAt(path);
      const el = scope.current;
      if (!from || !el) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const src = from.title ?? from.card;
        const dst = el.getBoundingClientRect();
        gsap.from(el, {
          x: src.left - dst.left,
          // The new screen opens at the top, whatever the scroll position still is right now.
          y: src.top - (dst.top + window.scrollY),
          scale: from.title ? src.height / dst.height : 1,
          transformOrigin: "0 0",
          duration: 0.42,
          ease: "power3.out",
          clearProps: CLEAR_ORIGIN,
        });
      });
    },
    { scope },
  );
}

/** The card's surface grows to the size of the screen behind the content, fading as it goes. */
function openSurface(from: DOMRect, column: DOMRect): HTMLElement {
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "pointer-events-none fixed top-0 -z-10 rounded-3xl bg-zinc-800";
  Object.assign(ghost.style, { left: `${column.left}px`, width: `${column.width}px`, height: `${window.innerHeight}px` });
  document.body.append(ghost);
  gsap.set(ghost, { transformOrigin: "0 0" });
  gsap.fromTo(
    ghost,
    { x: from.left - column.left, y: from.top, scaleX: from.width / column.width, scaleY: from.height / window.innerHeight },
    { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.42, ease: "power3.out" },
  );
  gsap.to(ghost, { opacity: 0, duration: 0.3, delay: 0.14, ease: "power1.in", onComplete: () => ghost.remove() });
  return ghost;
}

// ---------- Page transitions ----------

const depth = (path: string) => path.split("/").filter(Boolean).length;

/** Every client navigation: the new screen slides in, from the right going deeper and from the left going back. */
export function usePageEnter(scope: Scope, pathname: string) {
  const last = useRef<string | null>(null);
  useGSAP(
    () => {
      const from = last.current;
      last.current = pathname;
      const page = scope.current;
      if (!page || from === null || from === pathname) return;
      const shared = arrivingAt(pathname);
      gsap.matchMedia().add(MOTION_OK, () => {
        if (!shared) {
          const x = depth(pathname) < depth(from) ? -28 : 28;
          gsap.from(page, { opacity: 0, x, duration: 0.28, ease: "power3.out", clearProps: CLEAR });
          return;
        }
        // Earlier screens stay mounted but hidden (cacheComponents): only the visible one moves.
        const main = [...page.querySelectorAll("main")].find((m) => m.offsetParent !== null);
        const rest = besidesShared(main?.children ?? []);
        if (rest.length > 0) {
          gsap.from(rest, { opacity: 0, y: 14, duration: 0.3, delay: 0.08, ease: "power2.out", stagger: { amount: 0.15 }, clearProps: CLEAR });
        }
        const ghost = openSurface(shared.card, page.getBoundingClientRect());
        return () => ghost.remove();
      });
    },
    { scope, dependencies: [pathname], revertOnUpdate: true },
  );
}

// ---------- Entrances ----------

/** Children of `scope` rise in, one after another. Children marked data-steady or data-bro are left alone. */
export function useRiseIn(scope: Scope, { y, duration, spread }: { y: number; duration: number; spread: number }) {
  useGSAP(
    () => {
      const items = besidesShared(scope.current?.children ?? []).filter((el) => !el.matches("[data-steady], [data-bro]"));
      if (items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(items, { opacity: 0, y, duration, ease: "power2.out", stagger: { amount: spread }, clearProps: CLEAR });
      });
    },
    { scope },
  );
}

/** The teaching reveal: [data-flip] cards turn over like a card on a table, the rest rises, then the marks pop. */
export function useReveal(scope: Scope) {
  useGSAP(
    () => {
      const items = [...(scope.current?.children ?? [])].filter((el) => !el.matches("[data-bro]"));
      if (items.length === 0) return;
      const marks = items.flatMap((el) => [...el.querySelectorAll("[data-mark]")]);
      gsap.matchMedia().add(MOTION_OK, () => {
        const tl = gsap.timeline();
        items.forEach((el, i) => {
          const at = Math.min(i * 0.07, 0.45);
          if (el.matches("[data-flip]")) {
            // Perspective is the same at both ends: tweened toward 0 it warps the card, and past 0 the browser drops the transform.
            const lens = { transformPerspective: 900, transformOrigin: "50% 0%" };
            tl.fromTo(
              el,
              { ...lens, opacity: 0, rotationX: -80 },
              { ...lens, opacity: 1, rotationX: 0, duration: 0.55, ease: "back.out(1.5)", clearProps: CLEAR_ORIGIN },
              at,
            );
          } else {
            tl.from(el, { opacity: 0, y: 18, duration: 0.4, ease: "power2.out", clearProps: CLEAR }, at);
          }
        });
        if (marks.length > 0) tl.from(marks, { scale: 0, duration: 0.3, ease: "back.out(3)", stagger: 0.07, clearProps: CLEAR }, 0.3);
      });
    },
    { scope },
  );
}

/** Placeholder to content: once `ready`, everything marked data-swap fades in where its skeleton was. */
export function useSwapIn(scope: Scope, ready: boolean) {
  useGSAP(
    () => {
      const items = [...(scope.current?.querySelectorAll("[data-swap]") ?? [])];
      if (!ready || items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(items, { opacity: 0, duration: 0.3, ease: "power1.out", stagger: 0.04, clearProps: CLEAR });
      });
    },
    { scope, dependencies: [ready] },
  );
}

/** Home mode cards: fade up when arriving from another screen; on a first load, where they are already painted, a small ripple. */
export function useCardEntrance(scope: Scope) {
  const hydrating = useHydrating();
  useGSAP(
    () => {
      const items = [...(scope.current?.children ?? [])];
      if (items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        if (hydrating) {
          gsap.to(items, {
            keyframes: { y: [0, -5, 0] },
            duration: 0.45,
            ease: "sine.inOut",
            stagger: 0.07,
            // clearProps has no effect on a keyframes tween, so clear once the last card is done.
            onComplete: () => gsap.set(items, { clearProps: CLEAR }),
          });
        } else {
          gsap.from(items, { opacity: 0, y: 10, duration: 0.35, ease: "power2.out", stagger: 0.06, clearProps: CLEAR });
        }
      });
    },
    { scope },
  );
}

// ---------- Answers ----------

/**
 * A tapped answer. Graded: a right answer pops with a ring of light; a wrong one shakes its head, then the key
 * steps forward. Ungraded (correct null, as in Rounds): the same small pop whatever was tapped, so it gives nothing away.
 */
export function useAnswerFeedback(scope: Scope, selected: number | null, correct: number | null) {
  useGSAP(
    () => {
      if (selected === null) return;
      const find = (id: number | null) => scope.current?.querySelector(`[data-option="${id}"]`) ?? null;
      const chosen = find(selected);
      if (!chosen) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        if (correct === null) {
          gsap.fromTo(chosen, { scale: 0.97 }, { scale: 1, duration: 0.18, ease: "back.out(4)", clearProps: CLEAR });
          return;
        }
        const right = selected === correct;
        const key = right ? chosen : find(correct);
        const at = right ? 0 : 0.2;
        const tl = gsap.timeline();
        if (!right) {
          tl.to(chosen, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: 0.38, ease: "power1.inOut" }, 0);
          tl.from(chosen.querySelector("[data-badge]"), { scale: 0, duration: 0.25, ease: "back.out(3)", clearProps: CLEAR }, 0.05);
        }
        if (key) {
          tl.fromTo(key, { scale: 0.97 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.1, 0.45)", clearProps: CLEAR, immediateRender: false }, at);
          tl.from(key.querySelector("[data-badge]"), { scale: 0, rotation: -60, duration: 0.35, ease: "back.out(3)", clearProps: CLEAR }, at + 0.05);
          tl.fromTo(key.querySelector("[data-ring]"), { opacity: 0.9, scaleX: 1, scaleY: 1 }, { opacity: 0, scaleX: 1.04, scaleY: 1.25, duration: 0.5, ease: "power2.out", immediateRender: false }, at);
        }
      });
    },
    { scope, dependencies: [selected, correct], revertOnUpdate: true },
  );
}

// ---------- Progress ----------

/** A bar grows from its last value to `value` (0 to 1). The fill's width is already final; it slides out from under the track's edge. */
export function useBarGrow(fill: Scope, value: number) {
  const last = useRef(0);
  useGSAP(
    () => {
      const from = last.current;
      last.current = value;
      if (!fill.current || value <= from) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          fill.current,
          { xPercent: ((from - value) / value) * 100 },
          { xPercent: 0, duration: 0.6, ease: "power3.out", overwrite: true, clearProps: "transform" },
        );
      });
    },
    { dependencies: [value] },
  );
}

/** A score counts up to its value, which is already in the markup. */
export function useCountUp(scope: Scope, value: number) {
  useGSAP(
    () => {
      const el = scope.current;
      if (!el || value <= 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const n = { v: 0 };
        const show = () => (el.textContent = String(Math.round(n.v)));
        show();
        gsap.to(n, { v: value, duration: 0.8, delay: 0.15, ease: "power2.out", onUpdate: show });
        return () => (el.textContent = String(value));
      });
    },
    { scope, dependencies: [value], revertOnUpdate: true },
  );
}

// ---------- Mascot ----------

/** How high he bounces back, in px: a facepalm lands heavy, a fast correct answer barely touches the floor. */
const REBOUND: Record<BroPose, number> = { press: 12, thumbs: 16, jump: 26, facepalm: 4, deadlift: 8 };

/**
 * Mascot changing state: he drops in, squashes on landing, rebounds and settles, and his bubble springs out on impact.
 * `state` names the reaction. Targets wrappers, not the svg: the svg's own transform belongs to the looping CSS pose.
 */
export function useBroEntrance(scope: Scope, state: string, pose: BroPose) {
  const hydrating = useHydrating();
  useGSAP(
    () => {
      if (hydrating) return;
      const up = REBOUND[pose];
      gsap.matchMedia().add(MOTION_OK, () => {
        const figure = "[data-bro-figure]";
        gsap.set(figure, { transformOrigin: "50% 100%" });
        gsap
          .timeline()
          .from(figure, { opacity: 0, duration: 0.1 }, 0)
          // Falling speeds up and rising slows down; hang time follows the square root of the height.
          .fromTo(figure, { y: -56, scaleX: 0.94, scaleY: 1.08 }, { y: 0, duration: 0.24, ease: "power2.in" }, 0)
          .to(figure, { scaleX: 1.16, scaleY: 0.8, duration: 0.07, ease: "power2.out" })
          .addLabel("impact")
          .to(figure, { y: -up, scaleX: 0.97, scaleY: 1.05, duration: 0.032 * Math.sqrt(up), ease: "power2.out" })
          .to(figure, { y: 0, duration: 0.032 * Math.sqrt(up), ease: "power2.in" })
          .to(figure, { keyframes: { scaleX: [1.07, 1], scaleY: [0.92, 1] }, duration: 0.24, ease: "power1.out" })
          .set(figure, { clearProps: CLEAR_ORIGIN })
          .from("[data-bro-bubble]", { opacity: 0, scale: 0.5, transformOrigin: "0% 50%", duration: 0.5, ease: "elastic.out(1, 0.6)", clearProps: CLEAR_ORIGIN }, "impact");
      });
    },
    { scope, dependencies: [state], revertOnUpdate: true },
  );
}

// ---------- Celebration ----------

/** Set complete: the pieces inside `scope` (invisible at rest) are tossed up once and fall. */
export function useBurst(scope: Scope) {
  useGSAP(
    () => {
      const pieces = [...(scope.current?.children ?? [])];
      if (pieces.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        pieces.forEach((el, i) => {
          // A fixed fan, not random: even spread, varied height.
          const side = (i / (pieces.length - 1)) * 2 - 1;
          const height = 50 + ((i * 37) % 45);
          gsap
            .timeline({ delay: 0.3 + (i % 4) * 0.03 })
            .set(el, { opacity: 0.9 })
            .to(el, { x: side * 150, rotation: side * 260, duration: 1.1, ease: "power1.out" }, 0)
            .to(el, { y: -height, duration: 0.4, ease: "power2.out" }, 0)
            .to(el, { y: 70, duration: 0.7, ease: "power2.in" }, 0.4)
            .to(el, { opacity: 0, duration: 0.35 }, 0.75);
        });
      });
    },
    { scope },
  );
}

// ---------- Film zoom ----------

/**
 * Zoom and pan for one film. Buttons ease to the next step; fingers move it directly, with no lag.
 * `box` is the scaled element, its parent the frame. --film-scale lets the pins keep their size on every frame.
 */
export function useFilmZoom(box: Scope, onZoomed: (zoomed: boolean) => void) {
  /** Where the film is heading, so quick taps on + add up. */
  const target = useRef<FilmView>(FIT);

  useGSAP(() => {
    const el = box.current;
    return () => gsap.killTweensOf(el);
  });

  const sizes = () => {
    const el = box.current!;
    const frame = el.parentElement!;
    return [
      { w: el.offsetWidth, h: el.offsetHeight },
      { w: frame.clientWidth, h: frame.clientHeight },
    ] as const;
  };

  /** Off the GPU once still: a kept layer holds the unzoomed resolution, and Safari would show a soft film. */
  const settle = () => gsap.set(box.current, { force3D: false });

  const go = (next: FilmView, smooth: boolean, duration = 0.35) => {
    const el = box.current!;
    target.current = next;
    onZoomed(next.scale > 1);
    const pins = () => el.style.setProperty("--film-scale", String(gsap.getProperty(el, "scaleX")));
    gsap.killTweensOf(el);
    if (smooth && motionOK()) {
      gsap.to(el, { ...next, duration, ease: "power3.out", onUpdate: pins, onComplete: settle });
    } else {
      // On the GPU while fingers move it; settle() ends that.
      gsap.set(el, { ...next, force3D: !smooth });
      pins();
    }
  };

  return {
    /** A finger lands: stop any easing exactly where the film is now. */
    grab() {
      const el = box.current!;
      const now = (p: string) => Number(gsap.getProperty(el, p));
      gsap.killTweensOf(el);
      target.current = { scale: now("scaleX"), x: now("x"), y: now("y") };
    },
    /** at: screen position to hold still; the frame's center when omitted. */
    zoomBy(factor: number, smooth: boolean, at?: Point) {
      const r = box.current!.parentElement!.getBoundingClientRect();
      const about = at ? { x: at.x - r.left - r.width / 2, y: at.y - r.top - r.height / 2 } : { x: 0, y: 0 };
      go(zoomAbout(target.current, factor, about, ...sizes()), smooth);
    },
    panBy(dx: number, dy: number) {
      const t = target.current;
      go(clampView({ ...t, x: t.x + dx, y: t.y + dy }, ...sizes()), false);
    },
    /** Fingers lifted: glide on from `speed` (px per ms), or just stop. */
    release(speed: Point) {
      const t = target.current;
      if (t.scale > 1 && Math.hypot(speed.x, speed.y) > 0.1 && motionOK()) {
        go(clampView({ ...t, x: t.x + speed.x * 220, y: t.y + speed.y * 220 }, ...sizes()), true, 0.7);
      } else {
        settle();
      }
    },
    /** Double tap: in on that spot, or back out. */
    toggle(at: Point) {
      if (target.current.scale > 1) go(FIT, true);
      else this.zoomBy(TAP_SCALE, true, at);
    },
    reset() {
      go(FIT, true);
    },
  };
}
