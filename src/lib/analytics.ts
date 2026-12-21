// Page views only (DECISIONS.md 2026-12-21). Pure, so Vitest covers it directly.

export interface OutgoingEvent {
  type: "pageview" | "event";
  url: string;
}

/**
 * What may leave the device: a page view with its path and nothing else. Query strings are cut
 * because ours carry learner data (/learn?review=<missed cases>, ?reveal=<case>&a=<answers>).
 * Anything that is not a page view is dropped, so a stray custom event sends nothing.
 */
export function pageViewOnly(event: OutgoingEvent): OutgoingEvent | null {
  if (event.type !== "pageview") return null;
  try {
    const u = new URL(event.url);
    if (u.pathname === "/stats") return null; // the owner checking the numbers is not traffic
    return { type: "pageview", url: u.origin + u.pathname };
  } catch {
    return null;
  }
}
