/**
 * Motion tokens: the one place for lengths (seconds), curves and springs. Used by GSAP (motion.ts) and by Motion
 * (components/Motion.tsx). The press values are repeated in globals.css, because tap feedback must work before
 * the scripts load; tests/motion.test.ts keeps the two equal.
 */
export const PRESS_SCALE = 0.97;

export const DURATION = {
  press: 0.12,
  /** Right or wrong showing after a tap, and the explanation opening. */
  feedback: 0.18,
  /** After a miss, the key answers this long after the tapped option. */
  keyDelay: 0.12,
  /** The next question or case coming in. */
  next: 0.22,
  /** A whole screen, or an entrance. */
  screen: 0.26,
  open: 0.36,
  shake: 0.36,
};

/** cubic-bezier control points. */
export const EASE_OUT = [0.2, 0, 0, 1] as const;

export const SPRING = {
  badge: { type: "spring", stiffness: 320, damping: 28 },
  /** Critically damped: a bar that overshot would show progress not made. */
  bar: { type: "spring", stiffness: 170, damping: 26.1 },
} as const;

/** How far a next question travels, in px. It comes from the right: every session only goes forward. */
export const NEXT_SHIFT = 24;
