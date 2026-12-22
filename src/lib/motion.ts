"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { clampView, FIT, TAP_SCALE, zoomAbout, type FilmView, type Point, type Size } from "./filmZoom";
import type { BroPose } from "./mascot";

gsap.registerPlugin(useGSAP);

/**
 * App motion (GSAP core only, no ScrollTrigger). House rules:
 * - opacity and transforms only, so nothing ever changes layout;
 * - nothing waits for an animation: no exit animations, and a button can be tapped while it fades in;
 * - nothing runs under prefers-reduced-motion, and content is then simply there;
 * - markup always holds the final state, and inline styles are cleared at the end;
 * - entrances state both ends (fromTo) and overwrite, so one that interrupts another cannot inherit a half-faded end;
 * - only what is on the first screen moves: each moving element is a GPU layer, and a phone has to paint all of them.
 */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const CLEAR = "transform,opacity";
const CLEAR_ORIGIN = "transform,transformOrigin,opacity";

/** One set of curves and lengths (seconds) for the whole app. */
const OUT = "power3.out";
const POP = "back.out(2.2)";
const FAST = 0.18;
const BASE = 0.26;
const OPEN = 0.36;
const SHAKE = 0.36;

type Scope = RefObject<HTMLElement | null>;

/** For motion started by an event instead of a render. */
export const motionOK = () => window.matchMedia(MOTION_OK).matches;

const noStore = () => () => {};

/** True while hydrating server HTML, i.e. the reader can already see it: fading it in would flash. */
function useHydrating(): boolean {
  return useSyncExternalStore(noStore, () => false, () => true);
}

/** Those of `els` that begin within one screen of `start`. The rest are simply there when scrolled to. */
function firstScreen(els: Element[], start: number): Element[] {
  return els.filter((el) => el.getBoundingClientRect().top - start < window.innerHeight);
}

/**
 * Back to what the stylesheet says. For anything tappable, instead of clearProps: that re-reads the element and would
 * bake a press in progress (the scale property, .press) into its transform for good.
 */
function restore(els: Element[]) {
  for (const el of els as HTMLElement[]) {
    for (const p of ["transform", "transform-origin", "translate", "rotate", "scale", "opacity"]) el.style.removeProperty(p);
    // GSAP re-reads the element for its next tween. The cache itself must stay: reverting a left screen needs it.
    const cache = (el as { _gsap?: { uncache?: number } })._gsap;
    if (cache) cache.uncache = 1;
  }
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
        gsap.fromTo(
          el,
          {
            x: src.left - dst.left,
            // The new screen opens at the top, whatever the scroll position still is right now.
            y: src.top - (dst.top + window.scrollY),
            scale: from.title ? src.height / dst.height : 1,
            transformOrigin: "0 0",
          },
          { x: 0, y: 0, scale: 1, duration: OPEN, ease: OUT, overwrite: true, clearProps: CLEAR_ORIGIN },
        );
      });
    },
    { scope },
  );
}

/** The card's surface grows to the size of the screen behind the content, fading as it goes. */
function openSurface(from: DOMRect, column: DOMRect): HTMLElement {
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "pointer-events-none fixed top-0 -z-10 rounded-3xl bg-raised";
  Object.assign(ghost.style, { left: `${column.left}px`, width: `${column.width}px`, height: `${window.innerHeight}px` });
  document.body.append(ghost);
  gsap.set(ghost, { transformOrigin: "0 0" });
  gsap.fromTo(
    ghost,
    { x: from.left - column.left, y: from.top, scaleX: from.width / column.width, scaleY: from.height / window.innerHeight },
    { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: OPEN, ease: OUT },
  );
  gsap.to(ghost, { opacity: 0, duration: 0.24, delay: 0.12, ease: "power1.in", onComplete: () => ghost.remove() });
  return ghost;
}

// ---------- Page transitions ----------

const depth = (path: string) => path.split("/").filter(Boolean).length;

/** Path of the screen last shown, and when a screen last started to slide in. */
let shownPath: string | null = null;
let slidAt = -Infinity;

/** iOS already animated an edge swipe back: sliding the screen in again would play it twice. */
let swipedAt = -Infinity;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (e) => {
    if (e.hasUAVisualTransition) swipedAt = performance.now();
  });
}

/**
 * True while a navigation is bringing the whole screen in: its contents ride along instead of fading a second time.
 * Contents run their effects before the page column does, so a new path means the page is about to move.
 */
function pageCarries(): boolean {
  return shownPath !== null && (window.location.pathname !== shownPath || performance.now() - slidAt < 150);
}

/** Every client navigation: the new screen slides in, from the right going deeper and from the left going back. */
export function usePageEnter(scope: Scope, pathname: string) {
  useGSAP(
    () => {
      const from = shownPath;
      shownPath = pathname;
      const page = scope.current;
      if (!page || from === null || from === pathname) return;
      const shared = arrivingAt(pathname);
      if (!shared) slidAt = performance.now();
      if (performance.now() - swipedAt < 1000) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        if (!shared) {
          const x = depth(pathname) < depth(from) ? -24 : 24;
          gsap.fromTo(page, { opacity: 0, x }, { opacity: 1, x: 0, duration: BASE, ease: OUT, overwrite: true, clearProps: CLEAR });
          return;
        }
        // Earlier screens stay mounted but hidden (cacheComponents): only the visible one moves.
        const main = [...page.querySelectorAll("main")].find((m) => m.offsetParent !== null);
        const rest = main ? firstScreen(besidesShared(main.children), main.getBoundingClientRect().top) : [];
        if (rest.length > 0) rise(rest, { y: 12, delay: 0.05, spread: 0.1 });
        const ghost = openSurface(shared.card, page.getBoundingClientRect());
        return () => ghost.remove();
      });
    },
    { scope, dependencies: [pathname], revertOnUpdate: true },
  );
}

// ---------- Menu drawer ----------

/**
 * The menu slides over the page and its backdrop fades. globals.css holds both resting places ([data-open]), so this only
 * covers the way between them. It sets off from wherever the drawer is, so a tap halfway simply turns it around.
 */
export function useDrawer(panel: Scope, backdrop: Scope, open: boolean) {
  /** How far out the drawer is: 0 closed, 1 open. */
  const out = useRef({ at: 0 });
  useGSAP(
    () => {
      const from = out.current.at;
      const to = open ? 1 : 0;
      if (from === to || !panel.current || !backdrop.current) return;
      // Where it ends if nothing moves (reduced motion).
      out.current.at = to;
      gsap.matchMedia().add(MOTION_OK, () => {
        const move = { duration: open ? BASE : FAST, ease: OUT, overwrite: true };
        // The place itself moves with them: reading it back from the panel fails once its styles are cleared.
        gsap.fromTo(out.current, { at: from }, { at: to, ...move });
        gsap.fromTo(panel.current, { x: 0, xPercent: (from - 1) * 100 }, { x: 0, xPercent: (to - 1) * 100, ...move, clearProps: CLEAR });
        gsap.fromTo(backdrop.current, { opacity: from }, { opacity: to, ...move, clearProps: CLEAR });
      });
    },
    // No revertOnUpdate: undoing the last slide would lose its place. The new one overwrites it instead.
    { dependencies: [open] },
  );
}

// ---------- Entrances ----------

function rise(items: Element[], { y, spread, delay = 0 }: { y: number; spread: number; delay?: number }) {
  gsap.fromTo(
    items,
    { opacity: 0, y },
    { opacity: 1, y: 0, duration: BASE, delay, ease: OUT, stagger: { amount: spread }, overwrite: "auto", onComplete: () => restore(items) },
  );
}

/** Children of `scope` rise in, one after another. Children marked data-steady or data-bro are left alone. */
export function useRiseIn(scope: Scope) {
  useGSAP(
    () => {
      const el = scope.current;
      if (!el || pageCarries()) return;
      const items = firstScreen(besidesShared(el.children), el.getBoundingClientRect().top).filter((x) => !x.matches("[data-steady], [data-bro]"));
      if (items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => rise(items, { y: 10, spread: 0.08 }));
    },
    { scope },
  );
}

/** The teaching reveal: [data-flip] cards turn over like a card on a table, the rest rises, then the marks pop. `shake`: a small jolt with it. */
export function useReveal(scope: Scope, shake: boolean) {
  useGSAP(
    () => {
      const stage = scope.current;
      if (!stage || pageCarries()) return;
      const items = firstScreen([...stage.children], stage.getBoundingClientRect().top).filter((el) => !el.matches("[data-bro]"));
      if (items.length === 0) return;
      const jolted = shake ? [...stage.children].slice(0, 4) : [];
      const marks = items.flatMap((el) => [...el.querySelectorAll("[data-mark]")]);
      gsap.matchMedia().add(MOTION_OK, () => {
        const tl = gsap.timeline({ onComplete: () => restore([...items, ...jolted]) });
        // The cards at the top, not the whole reveal: that is several screens tall, too much for a phone to move at once.
        if (jolted.length > 0) tl.to(jolted, { keyframes: { x: [0, -8, 8, -7, 6, -4, 2, 0] }, duration: SHAKE, ease: "none" }, 0);
        items.forEach((el, i) => {
          const at = Math.min(i * 0.045, 0.2);
          if (el.matches("[data-flip]")) {
            // Perspective is the same at both ends: tweened toward 0 it warps the card, and past 0 the browser drops the transform.
            const lens = { transformPerspective: 900, transformOrigin: "50% 0%" };
            tl.fromTo(
              el,
              { ...lens, opacity: 0, rotationX: -70 },
              { ...lens, opacity: 1, rotationX: 0, duration: 0.42, ease: "back.out(1.4)" },
              at,
            );
          } else {
            tl.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: BASE, ease: OUT }, at);
          }
        });
        if (marks.length > 0) tl.fromTo(marks, { scale: 0 }, { scale: 1, duration: FAST, ease: POP, stagger: 0.04, clearProps: CLEAR }, 0.18);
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
      if (!ready || items.length === 0 || pageCarries()) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(items, { opacity: 0 }, { opacity: 1, duration: FAST, ease: "none", overwrite: "auto", clearProps: CLEAR });
      });
    },
    { scope, dependencies: [ready] },
  );
}

/** Home mode cards: on a first load, where they are already painted, a small ripple. After a navigation they arrive with the screen. */
export function useCardEntrance(scope: Scope) {
  const hydrating = useHydrating();
  useGSAP(
    () => {
      const items = [...(scope.current?.children ?? [])];
      if (!hydrating || items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.to(items, {
          keyframes: { y: [0, -4, 0] },
          duration: 0.36,
          ease: "sine.inOut",
          stagger: 0.05,
          // clearProps has no effect on a keyframes tween, so clear once the last card is done.
          onComplete: () => gsap.set(items, { clearProps: CLEAR }),
        });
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
          gsap.fromTo(chosen, { scale: 0.97 }, { scale: 1, duration: FAST, ease: POP, onComplete: () => restore([chosen]) });
          return;
        }
        const right = selected === correct;
        const key = right ? chosen : find(correct);
        const at = right ? 0 : 0.12;
        const tl = gsap.timeline({ onComplete: () => restore(key ? [chosen, key] : [chosen]) });
        if (!right) {
          tl.to(chosen, { keyframes: { x: [0, -8, 7, -4, 0] }, duration: 0.28, ease: "power1.inOut" }, 0);
          tl.fromTo(chosen.querySelector("[data-badge]"), { scale: 0 }, { scale: 1, duration: FAST, ease: POP, clearProps: CLEAR }, 0);
        }
        if (key) {
          tl.fromTo(key, { scale: 0.97 }, { scale: 1, duration: 0.4, ease: "elastic.out(1.1, 0.5)", immediateRender: false }, at);
          tl.fromTo(key.querySelector("[data-badge]"), { scale: 0, rotation: -60 }, { scale: 1, rotation: 0, duration: BASE, ease: POP, clearProps: CLEAR }, at);
          tl.fromTo(key.querySelector("[data-ring]"), { opacity: 0.9, scaleX: 1, scaleY: 1 }, { opacity: 0, scaleX: 1.04, scaleY: 1.25, duration: 0.4, ease: OUT, immediateRender: false, clearProps: CLEAR }, at);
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
      const el = fill.current;
      if (!el || value === from) return;
      // Interrupted part way: go on from what is showing, not from where the last run would have ended.
      const showing = from * (1 + Number(gsap.getProperty(el, "xPercent")) / 100);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform" });
      if (value <= showing) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(el, { xPercent: (showing / value - 1) * 100 }, { xPercent: 0, duration: 0.4, ease: OUT, clearProps: "transform" });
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
        // Text is the one thing here that costs a layout, so write only when the number changes.
        let shown = "";
        const show = () => {
          const next = String(Math.round(n.v));
          if (next !== shown) el.textContent = shown = next;
        };
        show();
        gsap.to(n, { v: value, duration: 0.5, delay: 0.05, ease: "power2.out", onUpdate: show });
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
          .fromTo(figure, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0)
          // Falling speeds up and rising slows down; hang time follows the square root of the height.
          .fromTo(figure, { y: -48, scaleX: 0.94, scaleY: 1.08 }, { y: 0, duration: 0.18, ease: "power2.in" }, 0)
          .to(figure, { scaleX: 1.16, scaleY: 0.82, duration: 0.06, ease: "power2.out" })
          .addLabel("impact")
          .to(figure, { y: -up, scaleX: 0.97, scaleY: 1.05, duration: 0.028 * Math.sqrt(up), ease: "power2.out" })
          .to(figure, { y: 0, duration: 0.028 * Math.sqrt(up), ease: "power2.in" })
          .to(figure, { keyframes: { scaleX: [1.07, 1], scaleY: [0.93, 1] }, duration: 0.18, ease: "power1.out" })
          .set(figure, { clearProps: CLEAR_ORIGIN })
          .fromTo(
            "[data-bro-bubble]",
            { opacity: 0, scale: 0.6, transformOrigin: "0% 50%" },
            { opacity: 1, scale: 1, duration: BASE, ease: POP, clearProps: CLEAR_ORIGIN },
            "impact",
          );
      });
    },
    { scope, dependencies: [state], revertOnUpdate: true },
  );
}

/** His pose loops only while he can be seen: an SVG loop repaints every frame, even scrolled far away. */
export function useRestOffscreen(scope: Scope) {
  useEffect(() => {
    const el = scope.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-resting", !e.isIntersecting), { rootMargin: "40px" });
    io.observe(el);
    return () => io.disconnect();
  }, [scope]);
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
            .timeline({ delay: 0.12 + (i % 4) * 0.03 })
            .set(el, { opacity: 0.9 })
            .to(el, { x: side * 150, rotation: side * 260, duration: 1.1, ease: "power1.out" }, 0)
            .to(el, { y: -height, duration: 0.4, ease: "power2.out" }, 0)
            .to(el, { y: 70, duration: 0.7, ease: "power2.in" }, 0.4)
            .to(el, { opacity: 0, duration: 0.35 }, 0.75)
            .set(el, { clearProps: CLEAR });
        });
      });
    },
    { scope },
  );
}

// ---------- Film zoom ----------

/** A glide after a throw. OUT is 1 - (1 - t)^4, which starts at 4 x distance / duration: this distance starts it at finger speed. */
const GLIDE = 0.8;
const GLIDE_MS = (GLIDE * 1000) / 4;
/** A pinch let go this close to fit was meant to be fit; left there, the film would hold on to every swipe. */
const NEARLY_FIT = 1.08;

/**
 * Zoom and pan for one film. Buttons ease to the next step; fingers move it directly, painted once a frame.
 * `box` is the scaled element, its parent the frame. --film-scale lets the pins keep their size on every frame;
 * data-moving on the box is there only while it moves (globals.css gives the pins their own layer for it).
 */
export function useFilmZoom(box: Scope, onZoomed: (zoomed: boolean) => void) {
  /** Where the film is heading, so quick taps on + add up. */
  const target = useRef<FilmView>(FIT);
  /** Pending paint of a finger move. */
  const frame = useRef(0);
  /** Film and frame sizes and position, measured once per gesture: reading them on every move would force a layout. */
  const geometry = useRef<Geometry | null>(null);
  const pinScale = useRef(1);

  const pins = (scale: number) => {
    if (scale === pinScale.current) return;
    pinScale.current = scale;
    box.current?.style.setProperty("--film-scale", String(scale));
  };

  /** Off the GPU once still: a kept layer holds the unzoomed resolution, and Safari would show a soft film. */
  const settle = () => {
    geometry.current = null;
    const el = box.current;
    if (!el?.hasAttribute("data-moving")) return;
    gsap.set(el, { force3D: false });
    el.removeAttribute("data-moving");
  };

  /** Jump to the target now, dropping any easing or pending paint. */
  const land = (el: HTMLElement, force3D: boolean) => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    gsap.killTweensOf(el);
    gsap.set(el, { ...target.current, force3D });
    pins(target.current.scale);
  };

  useGSAP(() => {
    const el = box.current;
    // Leaving mid-move: the screen may be shown again later, so do not leave the film half way.
    return () => {
      if (!el?.hasAttribute("data-moving")) return;
      land(el, false);
      settle();
    };
  });

  const measure = (): Geometry => {
    const el = box.current!;
    const f = el.parentElement!;
    const r = f.getBoundingClientRect();
    return {
      film: { w: el.offsetWidth, h: el.offsetHeight },
      frame: { w: f.clientWidth, h: f.clientHeight },
      center: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
    };
  };
  const sizes = () => (geometry.current ??= measure());

  const head = (next: FilmView) => {
    target.current = next;
    onZoomed(next.scale > 1);
    box.current!.setAttribute("data-moving", "");
  };

  /** Follow the fingers: several moves in one frame are painted once. */
  const follow = (next: FilmView) => {
    head(next);
    frame.current ||= requestAnimationFrame(() => {
      if (box.current) land(box.current, true);
    });
  };

  const ease = (next: FilmView, duration = OPEN) => {
    const el = box.current!;
    if (frame.current) land(el, true);
    head(next);
    gsap.killTweensOf(el);
    if (motionOK()) {
      gsap.to(el, { ...next, duration, ease: OUT, onUpdate: () => pins(Number(gsap.getProperty(el, "scaleX"))), onComplete: settle });
    } else {
      land(el, false);
      settle();
    }
  };

  const zoomed = (factor: number, at?: Point) => {
    const g = sizes();
    const about = at ? { x: at.x - g.center.x, y: at.y - g.center.y } : { x: 0, y: 0 };
    return zoomAbout(target.current, factor, about, g.film, g.frame);
  };
  const panned = (dx: number, dy: number) => {
    const g = sizes();
    const t = target.current;
    return clampView({ ...t, x: t.x + dx, y: t.y + dy }, g.film, g.frame);
  };

  return {
    /** A finger lands: stop any easing exactly where the film is now. */
    grab() {
      const el = box.current!;
      geometry.current = null;
      if (frame.current || !gsap.isTweening(el)) return;
      const now = (p: string) => Number(gsap.getProperty(el, p));
      gsap.killTweensOf(el);
      target.current = { scale: now("scaleX"), x: now("x"), y: now("y") };
    },
    /** A button: the next step, about the frame's center. */
    zoomBy(factor: number) {
      geometry.current = null;
      ease(zoomed(factor));
    },
    /** Fingers moved by dx, dy and spread by `factor` around `at` (screen position before the move). */
    move(dx: number, dy: number, factor: number, at: Point) {
      // One finger on a film that fits is the page's to scroll.
      if (factor === 1 && target.current.scale === 1) return;
      if (factor !== 1) target.current = zoomed(factor, at);
      follow(panned(dx, dy));
    },
    /** Fingers lifted: glide on from `speed` (px per ms), or just stop. */
    release(speed: Point) {
      const el = box.current!;
      if (frame.current) land(el, true);
      const t = target.current;
      if (t.scale > 1 && t.scale < NEARLY_FIT) ease(FIT, BASE);
      else if (t.scale > 1 && Math.hypot(speed.x, speed.y) > 0.1 && motionOK()) ease(panned(speed.x * GLIDE_MS, speed.y * GLIDE_MS), GLIDE);
      else if (t.scale === 1 && el.hasAttribute("data-moving")) ease(FIT, FAST);
      else settle();
    },
    /** Double tap: in on that spot, or back out. */
    toggle(at: Point) {
      ease(target.current.scale > 1 ? FIT : zoomed(TAP_SCALE, at));
    },
    reset() {
      ease(FIT);
    },
  };
}

interface Geometry {
  film: Size;
  frame: Size;
  /** Of the frame, on screen. */
  center: Point;
}
