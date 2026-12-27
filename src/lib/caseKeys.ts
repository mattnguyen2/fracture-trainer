// Keyboard on a case, for a desktop: 1 to 5 answer, up and down move between answers, left and right switch the film's view
// (or move between the confidence buttons), Enter moves on. It presses the buttons that are on screen, so every mode works
// the same way and no screen has its own key handling. Buttons say what they are with data-option, data-confidence and data-go.

export type KeyMove = { kind: "option"; index: number } | { kind: "step"; group: "options" | "confidence" | "views"; by: 1 | -1 } | { kind: "go" };

/** What a key means, given what is on screen. Null: leave it to the browser. */
export function keyMove(key: string, on: { options: number; confidence: boolean; views: number }): KeyMove | null {
  if (key === "Enter") return { kind: "go" };
  if (/^[1-9]$/.test(key)) return +key <= on.options ? { kind: "option", index: +key - 1 } : null;
  const by = key === "ArrowDown" || key === "ArrowRight" ? 1 : key === "ArrowUp" || key === "ArrowLeft" ? -1 : null;
  if (by === null) return null;
  if (on.confidence) return { kind: "step", group: "confidence", by };
  // Up and down keep scrolling the page once the question is answered.
  if (key === "ArrowUp" || key === "ArrowDown") return on.options > 0 ? { kind: "step", group: "options", by } : null;
  return on.views > 1 ? { kind: "step", group: "views", by } : null;
}

/** On screen and pressable. Earlier screens stay mounted but hidden (cacheComponents), so they are filtered out here. */
const live = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(`main ${selector}`)].filter((el) => el.offsetParent !== null && !el.matches(":disabled"));

/** Typing, a range slider, or a control with its own keys. A disabled button is nothing: that is the answer just picked. */
const ownsKeys = (el: Element | null) => !!el && el !== document.body && el.matches("input, textarea, select, [role=application], [role=radio]");

export function onCaseKey(e: KeyboardEvent) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const at = document.activeElement;
  if (ownsKeys(at) || document.querySelector("dialog[open], [data-menu-open]")) return;
  const options = live("[data-option]");
  const confidence = live("[data-confidence]");
  const views = live("[role=tab]");
  const move = keyMove(e.key, { options: options.length, confidence: confidence.length > 0, views: views.length });
  if (!move) return;
  if (move.kind === "go") {
    // A focused control gets its own Enter. Held down, Enter must not run through the case.
    if (e.repeat || at?.matches("a, button:not(:disabled), summary")) return;
    const go = live("[data-go]").at(-1);
    if (!go) return;
    e.preventDefault();
    go.click();
    return;
  }
  e.preventDefault();
  if (move.kind === "option") {
    if (e.repeat) return;
    options[move.index].focus({ preventScroll: true });
    options[move.index].click();
    return;
  }
  const group = { options, confidence, views }[move.group];
  const now = move.group === "views" ? group.findIndex((v) => v.ariaSelected === "true") : group.indexOf(at as HTMLElement);
  const next = now < 0 ? (move.by > 0 ? 0 : group.length - 1) : (now + move.by + group.length) % group.length;
  if (move.group === "views") group[next].click();
  else group[next].focus();
}
