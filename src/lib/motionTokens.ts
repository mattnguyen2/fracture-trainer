/**
 * Motion tokens: the one place for lengths (seconds), curves and springs, played by motion.ts. The press values are repeated in globals.css, because tap feedback must work before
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

type Bezier = readonly [number, number, number, number];
/** The curves of the bigger moves. A y above 1 goes past the end and comes back. */
export const EASE: Record<"settle" | "pop" | "flip" | "fall" | "lift", Bezier> = {
  /** Fast off, long settle: screens, entrances, the drawer. */
  settle: [0.2, 0.8, 0.4, 1],
  pop: [1 / 3, 1.733, 2 / 3, 1],
  flip: [1 / 3, 1.467, 2 / 3, 1],
  /** Gravity, down and up. */
  fall: [1 / 3, 0, 2 / 3, 0],
  lift: [1 / 3, 1, 2 / 3, 1],
};

export const SPRING = {
  badge: { type: "spring", stiffness: 320, damping: 28 },
  /** Critically damped: a bar that overshot would show progress not made. */
  bar: { type: "spring", stiffness: 170, damping: 26.1 },
} as const;

/** How far a next question or screen travels, in px: in from the right, or from the left going back. */
export const NEXT_SHIFT = 24;
