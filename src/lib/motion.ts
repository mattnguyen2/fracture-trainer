"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useSyncExternalStore, type RefObject } from "react";

gsap.registerPlugin(useGSAP);

/**
 * App motion (GSAP core only, no ScrollTrigger). House rules:
 * - opacity and transforms only, so nothing ever changes layout;
 * - fading never hides a control, so a button can be tapped while it is still fading in;
 * - nothing runs under prefers-reduced-motion, and content is then simply there;
 * - inline styles are cleared at the end, so no transform lingers on a card.
 */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const CLEAR = "transform,opacity";

const noStore = () => () => {};

/** True while hydrating server HTML, i.e. the reader can already see it: fading it in would flash. */
function useHydrating(): boolean {
  return useSyncExternalStore(noStore, () => false, () => true);
}

/** Children of `scope` rise in, one after another. Children marked data-steady or data-bro are left alone. */
export function useRiseIn(scope: RefObject<HTMLElement | null>, { y, duration, spread }: { y: number; duration: number; spread: number }) {
  useGSAP(
    () => {
      const items = [...(scope.current?.children ?? [])].filter((el) => !el.matches("[data-steady], [data-bro]"));
      if (items.length === 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(items, { opacity: 0, y, duration, ease: "power2.out", stagger: { amount: spread }, clearProps: CLEAR });
      });
    },
    { scope },
  );
}

/** Home mode cards: fade up when arriving from another screen; on a first load, where they are already painted, a small ripple. */
export function useCardEntrance(scope: RefObject<HTMLElement | null>) {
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

/**
 * Mascot changing state: the figure pops in, then its speech bubble. `state` names the reaction.
 * Targets wrappers, not the svg: the svg's own transform belongs to the looping CSS pose animation.
 */
export function useBroEntrance(scope: RefObject<HTMLElement | null>, state: string) {
  const hydrating = useHydrating();
  useGSAP(
    () => {
      if (hydrating) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap
          .timeline()
          .from("[data-bro-figure]", { opacity: 0, scale: 0.7, transformOrigin: "50% 100%", duration: 0.35, ease: "back.out(2)", clearProps: "transform,transformOrigin,opacity" })
          .from("[data-bro-bubble]", { opacity: 0, scale: 0.6, transformOrigin: "0% 50%", duration: 0.25, ease: "back.out(2)", clearProps: "transform,transformOrigin,opacity" }, 0.15);
      });
    },
    { scope, dependencies: [state], revertOnUpdate: true },
  );
}
