"use client";

import { animateValue, spring } from "motion";
import { animate } from "motion/mini";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { clampView, FIT, TAP_SCALE, zoomAbout, type FilmView, type Point, type Size } from "./filmZoom";
import type { BroPose } from "./mascot";
import { DURATION, EASE, EASE_OUT, NEXT_SHIFT, SPRING } from "./motionTokens";

/**
 * App motion, all of it on Motion: its small browser-engine build (motion/mini), plus its value driver for the film and the scores.
 * The m components are left out on purpose: they would double the script. components/Motion.tsx wraps these hooks. Rules:
 * - opacity and transforms only, so nothing ever changes layout;
 * - nothing waits for an animation: no exit animations, and a button can be tapped while it fades in;
 * - nothing runs under prefers-reduced-motion, and content is then simply there;
 * - markup always holds the final state, and inline styles are cleared at the end;
 * - entrances state both ends, so one that interrupts another cannot inherit a half-faded end;
 * - only what is on the first screen moves: each moving element is a GPU layer, and a phone has to paint all of them.
 */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const { feedback: FAST, screen: BASE, open: OPEN, shake: SHAKE } = DURATION;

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

type Undo = () => void;

/**
 * Every animation of an element goes through here: it runs in the browser's own engine (motion/mini), and at the end the
 * element is back to what the stylesheet says. Two at once on one element need two properties: transform and translate.
 * The first keyframe already shows during a delay. Returns the way to drop it.
 */
function play(el: Element, keyframes: Parameters<typeof animate>[1], options: Parameters<typeof animate>[2]): Undo {
  if (!motionOK()) return () => {};
  const clear = () => {
    for (const p of Object.keys(keyframes)) (el as HTMLElement).style.removeProperty(p);
  };
  const running = animate(el, keyframes, options);
  running.then(clear);
  return () => {
    running.cancel();
    clear();
  };
}

const undoAll = (undo: Undo[]) => () => undo.forEach((u) => u());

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
  useLayoutEffect(() => {
    const from = arrivingAt(path);
    const el = scope.current;
    if (!from || !el) return;
    const src = from.title ?? from.card;
    const dst = el.getBoundingClientRect();
    // The new screen opens at the top, whatever the scroll position still is right now.
    const start = `translate(${src.left - dst.left}px, ${src.top - (dst.top + window.scrollY)}px) scale(${from.title ? src.height / dst.height : 1})`;
    return play(el, { transform: [start, "translate(0px, 0px) scale(1)"] }, { duration: OPEN, ease: EASE.settle });
  }, [scope, path]);
}

/** The card's surface grows to the size of the screen behind the content, fading as it goes. */
function openSurface(from: DOMRect, column: DOMRect): Undo {
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "pointer-events-none fixed top-0 -z-10 origin-top-left rounded-card bg-raised";
  Object.assign(ghost.style, { left: `${column.left}px`, width: `${column.width}px`, height: `${window.innerHeight}px` });
  document.body.append(ghost);
  const start = `translate(${from.left - column.left}px, ${from.top}px) scale(${from.width / column.width}, ${from.height / window.innerHeight})`;
  play(ghost, { transform: [start, "translate(0px, 0px) scale(1, 1)"] }, { duration: OPEN, ease: EASE.settle });
  animate(ghost, { opacity: [1, 0] }, { duration: 0.24, delay: 0.12, ease: "easeIn" }).then(() => ghost.remove());
  return () => ghost.remove();
}

// ---------- Page transitions ----------

const depth = (path: string) => path.split("/").filter(Boolean).length;

/** Next to each other in one series: two cases of a pack, two pairs. */
const beside = (a: string, b: string) => {
  const parent = (path: string) => path.slice(0, path.lastIndexOf("/"));
  return parent(a) !== "" && parent(a) === parent(b);
};

/** Path a "Previous" link is opening. */
let backTo: string | null = null;
/** Call from a "Previous" link's onNavigate: its screen has the same depth, so nothing else says it lies to the left. */
export function goBackTo(path: string) {
  backTo = path;
}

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
export function pageCarries(): boolean {
  return shownPath !== null && (window.location.pathname !== shownPath || performance.now() - slidAt < 150);
}

/** Every client navigation: the new screen slides in, from the right going deeper or on, and from the left going back. */
export function usePageEnter(scope: Scope, pathname: string) {
  useLayoutEffect(() => {
    const from = shownPath;
    const back = backTo === pathname;
    shownPath = pathname;
    backTo = null;
    const page = scope.current;
    if (!page || from === null || from === pathname) return;
    const shared = arrivingAt(pathname);
    if (!shared) slidAt = performance.now();
    if (performance.now() - swipedAt < 1000 || !motionOK()) return;
    if (!shared) {
      const x = back || depth(pathname) < depth(from) ? -NEXT_SHIFT : NEXT_SHIFT;
      // The next case or pair moves like the next question.
      const pace = beside(from, pathname) ? { duration: DURATION.next, ease: EASE_OUT } : { duration: BASE, ease: EASE.settle };
      return play(page, { opacity: [0, 1], transform: [`translateX(${x}px)`, "translateX(0px)"] }, pace);
    }
    // Earlier screens stay mounted but hidden (cacheComponents): only the visible one moves.
    const main = [...page.querySelectorAll("main")].find((m) => m.offsetParent !== null);
    const rest = main ? firstScreen(besidesShared(main.children), main.getBoundingClientRect().top) : [];
    return undoAll([...rise(rest, { y: 12, delay: 0.05, spread: 0.1 }), openSurface(shared.card, page.getBoundingClientRect())]);
  }, [scope, pathname]);
}

// ---------- Menu drawer ----------

/**
 * The menu slides over the page and its backdrop fades. globals.css holds both resting places ([data-open]), so this only
 * covers the way between them. It sets off from wherever the drawer is, so a tap halfway simply turns it around.
 */
export function useDrawer(panel: Scope, backdrop: Scope, open: boolean) {
  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current === open || !panel.current || !backdrop.current) return;
    was.current = open;
    // null: from where it is now.
    const halfway = panel.current.getAnimations().length > 0;
    const pace = { duration: open ? BASE : FAST, ease: EASE.settle };
    const [out, home] = ["translateX(-100%)", "translateX(0%)"];
    play(panel.current, { transform: open ? [halfway ? null : out, home] : [halfway ? null : home, out] }, pace);
    play(backdrop.current, { opacity: open ? [halfway ? null : 0, 1] : [halfway ? null : 1, 0] }, pace);
    // No cleanup: undoing the last slide would lose its place. The new one takes over instead.
  }, [panel, backdrop, open]);
}

// ---------- Entrances ----------

/** One after another, `spread` seconds from the first to the last. */
function rise(items: Element[], { y, spread, delay = 0 }: { y: number; spread: number; delay?: number }): Undo[] {
  const step = spread / Math.max(1, items.length - 1);
  return items.map((el, i) =>
    play(el, { opacity: [0, 1], transform: [`translateY(${y}px)`, "translateY(0px)"] }, { duration: BASE, delay: delay + i * step, ease: EASE.settle }),
  );
}

/** Children of `scope` rise in, one after another. Children marked data-steady or data-bro are left alone. */
export function useRiseIn(scope: Scope) {
  useLayoutEffect(() => {
    const el = scope.current;
    if (!el || pageCarries()) return;
    const items = firstScreen(besidesShared(el.children), el.getBoundingClientRect().top).filter((x) => !x.matches("[data-steady], [data-bro]"));
    return undoAll(rise(items, { y: 10, spread: 0.08 }));
  }, [scope]);
}

/** The teaching reveal: [data-flip] cards turn over like a card on a table, the rest rises, then the marks pop. `shake`: a small jolt with it. */
export function useReveal(scope: Scope, shake: boolean) {
  const jolt = useRef(shake);
  useLayoutEffect(() => {
    const stage = scope.current;
    if (!stage || pageCarries()) return;
    const items = firstScreen([...stage.children], stage.getBoundingClientRect().top).filter((el) => !el.matches("[data-bro]"));
    // The cards at the top, not the whole reveal: that is several screens tall, too much for a phone to move at once.
    const jolted = jolt.current ? [...stage.children].slice(0, 4) : [];
    const marks = items.flatMap((el) => [...el.querySelectorAll("[data-mark]")]);
    return undoAll([
      // translate, because the entrance has the transform.
      ...jolted.map((el) => play(el, { translate: [0, -8, 8, -7, 6, -4, 2, 0].map((x) => `${x}px`) }, { duration: SHAKE, ease: "linear" })),
      ...items.map((el, i) => {
        const delay = Math.min(i * 0.045, 0.2);
        // Perspective is the same at both ends: moved toward 0 it warps the card. The hinge is in globals.css.
        return el.matches("[data-flip]")
          ? play(el, { opacity: [0, 1], transform: ["perspective(900px) rotateX(-70deg)", "perspective(900px) rotateX(0deg)"] }, { duration: 0.42, delay, ease: EASE.flip })
          : play(el, { opacity: [0, 1], transform: ["translateY(14px)", "translateY(0px)"] }, { duration: BASE, delay, ease: EASE.settle });
      }),
      ...marks.map((el, i) => play(el, { transform: ["scale(0)", "scale(1)"] }, { duration: FAST, delay: 0.18 + i * 0.04, ease: EASE.pop })),
    ]);
  }, [scope]);
}

/** Placeholder to content: once `ready`, everything marked data-swap fades in where its skeleton was. */
export function useSwapIn(scope: Scope, ready: boolean) {
  useLayoutEffect(() => {
    if (!ready || pageCarries()) return;
    const items = [...(scope.current?.querySelectorAll("[data-swap]") ?? [])];
    return undoAll(items.map((el) => play(el, { opacity: [0, 1] }, { duration: FAST, ease: "linear" })));
  }, [scope, ready]);
}

/** Home mode cards: on a first load, where they are already painted, a small ripple. After a navigation they arrive with the screen. */
export function useCardEntrance(scope: Scope) {
  const first = useRef(useHydrating());
  useLayoutEffect(() => {
    if (!first.current) return;
    first.current = false;
    const items = [...(scope.current?.children ?? [])];
    return undoAll(
      items.map((el, i) =>
        play(el, { transform: ["translateY(0px)", "translateY(-4px)", "translateY(0px)"] }, { duration: 0.36, delay: i * 0.05, ease: ["easeInOut", "easeInOut"] }),
      ),
    );
  }, [scope]);
}

/** The next question or case comes in from the right. `still`: already carried in by something around it. */
export function useStepEnter(scope: Scope, still: boolean) {
  const stay = useRef(still);
  useLayoutEffect(() => {
    if (!scope.current || stay.current || pageCarries()) return;
    return play(scope.current, { opacity: [0, 1], transform: [`translateX(${NEXT_SHIFT}px)`, "translateX(0px)"] }, { duration: DURATION.next, ease: EASE_OUT });
  }, [scope]);
}

/** The 3D viewer's card comes up from below when a part is picked. */
export function useSlideUp(scope: Scope) {
  useLayoutEffect(() => {
    if (!scope.current) return;
    return play(scope.current, { opacity: [0, 1], transform: ["translateY(28px)", "translateY(0px)"] }, { duration: OPEN, ease: EASE.settle });
  }, [scope]);
}

// ---------- Answers ----------

/** The explanation: the card slides down inside a clip while its text slides up by as much, which keeps the text still. */
export function useOpening(card: Scope, text: Scope) {
  useLayoutEffect(() => {
    if (!card.current || !text.current || pageCarries()) return;
    const pace = { duration: FAST, ease: EASE_OUT };
    return undoAll([
      play(card.current, { transform: ["translateY(-100%)", "translateY(0%)"] }, pace),
      play(text.current, { transform: ["translateY(100%)", "translateY(0%)"] }, pace),
    ]);
  }, [card, text]);
}

/** The mark on a graded answer pops, `delay` seconds after the tap. */
export function useBadgePop(scope: Scope, delay: number) {
  useLayoutEffect(() => {
    if (!scope.current || pageCarries()) return;
    return play(scope.current, { transform: ["scale(0)", "scale(1)"] }, { ...SPRING.badge, type: spring, delay });
  }, [scope, delay]);
}

/**
 * A tapped answer. Graded: a right answer pops with a ring of light; a wrong one shakes its head, then the key
 * steps forward. The badges pop on their own (useBadgePop). Ungraded (correct null, as in Rounds): the same small pop whatever was tapped, so it gives nothing away.
 */
export function useAnswerFeedback(scope: Scope, selected: number | null, correct: number | null) {
  useLayoutEffect(() => {
    if (selected === null) return;
    const find = (id: number | null) => scope.current?.querySelector(`[data-option="${id}"]`) ?? null;
    const chosen = find(selected);
    if (!chosen) return;
    if (correct === null) return play(chosen, { transform: ["scale(0.97)", "scale(1)"] }, { duration: FAST, ease: EASE.pop });
    const right = selected === correct;
    const key = right ? chosen : find(correct);
    const ring = key?.querySelector("[data-ring]");
    // Both start at rest, then jump to their first look: during the delay nothing may show yet.
    const delay = right ? 0 : DURATION.keyDelay;
    const undo: Undo[] = [];
    if (!right) {
      const shake = [0, -8, 7, -4, 0].map((x) => `translateX(${x}px)`);
      undo.push(play(chosen, { transform: shake }, { duration: 0.28, ease: shake.slice(1).map(() => "easeInOut" as const) }));
    }
    if (key) undo.push(play(key, { transform: ["scale(1)", "scale(0.97)", "scale(1)"] }, { duration: FAST, delay, times: [0, 0.01, 1], ease: EASE_OUT }));
    if (ring) {
      undo.push(
        play(ring, { opacity: [0, 0.9, 0], transform: ["scale(1, 1)", "scale(1, 1)", "scale(1.04, 1.25)"] }, { duration: 0.4, delay, times: [0, 0.01, 1], ease: EASE.settle }),
      );
    }
    return undoAll(undo);
  }, [scope, selected, correct]);
}

// ---------- Scores ----------

/** A bar's fill springs from what it shows now to `value`. At rest its class holds it there. */
export function useBarFill(scope: Scope, value: number) {
  const shown = useRef(0);
  useLayoutEffect(() => {
    const el = scope.current;
    const from = shown.current;
    if (!el || from === value) return;
    shown.current = value;
    // null: from where it is now. No cleanup, for the same reason as the drawer.
    const start = el.getAnimations().length > 0 ? null : `scaleX(${from})`;
    play(el, { transform: [start, `scaleX(${value})`] }, { ...SPRING.bar, type: spring });
  }, [scope, value]);
}

const write = (el: HTMLElement, text: string) => {
  el.textContent = text;
};

/** A score counts up to its value, which is already in the markup. */
export function useCountUp(scope: Scope, value: number) {
  useLayoutEffect(() => {
    const el = scope.current;
    if (!el || value <= 0 || !motionOK()) return;
    // Text is the one thing here that costs a layout, so write only when the number changes.
    let shown = "";
    const show = (v: number) => {
      const next = String(Math.round(v));
      if (next === shown) return;
      shown = next;
      write(el, next);
    };
    show(0);
    const count = animateValue({ keyframes: [0, value], duration: 500, delay: 50, ease: "easeOut", onUpdate: show });
    return () => {
      count.stop();
      write(el, String(value));
    };
  }, [scope, value]);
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
  useLayoutEffect(() => {
    const figure = scope.current?.querySelector("[data-bro-figure]");
    const bubble = scope.current?.querySelector("[data-bro-bubble]");
    if (hydrating || !figure || !bubble) return;
    const up = REBOUND[pose];
    // Falling speeds up and rising slows down; hang time follows the square root of the height.
    const hang = 0.028 * Math.sqrt(up);
    const impact = 0.24;
    const at = (y: number, w: number, h: number) => `translateY(${y}px) scale(${w}, ${h})`;
    const steps = [
      { t: 0, to: at(-48, 0.94, 1.08), ease: EASE.fall },
      { t: 0.18, to: at(0, 0.94, 1.08), ease: EASE.lift },
      { t: impact, to: at(0, 1.16, 0.82), ease: EASE.lift },
      { t: impact + hang, to: at(-up, 0.97, 1.05), ease: EASE.fall },
      { t: impact + 2 * hang, to: at(0, 1.07, 0.93), ease: EASE.lift },
      { t: impact + 2 * hang + 0.18, to: at(0, 1, 1), ease: EASE.lift },
    ];
    const duration = steps[steps.length - 1].t;
    return undoAll([
      play(figure, { opacity: [0, 1] }, { duration: 0.08, ease: "easeOut" }),
      play(figure, { transform: steps.map((s) => s.to) }, { duration, times: steps.map((s) => s.t / duration), ease: steps.slice(1).map((_, i) => steps[i].ease) }),
      play(bubble, { opacity: [0, 1], transform: ["scale(0.6)", "scale(1)"] }, { duration: BASE, delay: impact, ease: EASE.pop }),
    ]);
    // hydrating is left out: it turns false right after a first load, and he is already standing there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, state, pose]);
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
  useLayoutEffect(() => {
    const pieces = [...(scope.current?.children ?? [])];
    return undoAll(
      pieces.flatMap((el, i) => {
        // A fixed fan, not random: even spread, varied height.
        const side = (i / (pieces.length - 1)) * 2 - 1;
        const height = 50 + ((i * 37) % 45);
        const toss = { duration: 1.1, delay: 0.12 + (i % 4) * 0.03 };
        return [
          play(el, { transform: ["translateX(0px) rotate(0deg)", `translateX(${side * 150}px) rotate(${side * 260}deg)`] }, { ...toss, ease: "easeOut" }),
          // Up and down on its own property, because it has its own curve.
          play(el, { translate: ["0px 0px", `0px ${-height}px`, "0px 70px"] }, { ...toss, times: [0, 0.36, 1], ease: [EASE.lift, EASE.fall] }),
          play(el, { opacity: [0, 0.9, 0.9, 0] }, { ...toss, times: [0, 0.01, 0.68, 1], ease: "linear" }),
        ];
      }),
    );
  }, [scope]);
}

// ---------- Film zoom ----------

/** Starts fast, at 4 x distance / duration, and settles. */
const settling = (t: number) => 1 - (1 - t) ** 4;
/** A glide after a throw: this distance starts it at finger speed. */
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
  /** What is on screen now, and the easing that is changing it. */
  const view = useRef<FilmView>(FIT);
  const easing = useRef<{ stop: () => void } | null>(null);

  const pins = (scale: number) => {
    if (scale === pinScale.current) return;
    pinScale.current = scale;
    box.current?.style.setProperty("--film-scale", String(scale));
  };

  /** `moving`: on its own GPU layer. */
  const paint = (el: HTMLElement, v: FilmView, moving: boolean) => {
    view.current = v;
    el.style.transform = moving ? `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.scale})` : v.scale === 1 ? "" : `translate(${v.x}px, ${v.y}px) scale(${v.scale})`;
    pins(v.scale);
  };

  const stop = () => {
    easing.current?.stop();
    easing.current = null;
  };

  /** Off the GPU once still: a kept layer holds the unzoomed resolution, and Safari would show a soft film. */
  const settle = () => {
    geometry.current = null;
    const el = box.current;
    if (!el?.hasAttribute("data-moving")) return;
    paint(el, view.current, false);
    el.removeAttribute("data-moving");
  };

  /** Jump to the target now, dropping any easing or pending paint. */
  const land = (el: HTMLElement, moving: boolean) => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    stop();
    paint(el, target.current, moving);
  };

  useLayoutEffect(() => {
    const el = box.current;
    // Leaving mid-move: the screen may be shown again later, so do not leave the film half way.
    return () => {
      if (!el?.hasAttribute("data-moving")) return;
      land(el, false);
      el.removeAttribute("data-moving");
    };
    // Only refs inside, so the first render's copy is as good as any.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    stop();
    if (motionOK()) {
      const from = view.current;
      const between = (a: number, b: number, k: number) => a + (b - a) * k;
      easing.current = animateValue({
        keyframes: [0, 1],
        duration: duration * 1000,
        ease: settling,
        onUpdate: (k: number) => paint(el, { scale: between(from.scale, next.scale, k), x: between(from.x, next.x, k), y: between(from.y, next.y, k) }, true),
        onComplete: () => {
          easing.current = null;
          settle();
        },
      });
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
      geometry.current = null;
      if (frame.current || !easing.current) return;
      stop();
      target.current = view.current;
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
