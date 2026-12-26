// The Key info card must highlight exactly the authored pieces and leave the history's words alone.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KeyInfo } from "@/components/CaseReveal";
import { loadCases } from "@/lib/content";

const decode = (s: string) =>
  s.replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

function render(history: string, pieces: string[]) {
  const html = renderToStaticMarkup(createElement(KeyInfo, { history, pieces }));
  const body = html.match(/<p[^>]*>([^]*)<\/p>/)![1];
  return {
    marks: [...body.matchAll(/<mark[^>]*>([^]*?)<\/mark>/g)].map((m) => decode(m[1])),
    text: decode(body.replace(/<[^>]+>/g, "")),
  };
}

describe("key info highlighting", () => {
  const cases = loadCases().filter((c) => c.keyInfo?.length);

  it("has live cases to check", () => expect(cases.length).toBeGreaterThan(0));

  it.each(cases.map((c) => [c.id, c] as const))("%s: each piece once, whole words, history unchanged", (_, c) => {
    const { marks, text } = render(c.history, c.keyInfo!);
    expect(text).toBe(c.history);
    expect([...marks].sort()).toEqual([...c.keyInfo!].sort());
    for (const k of c.keyInfo!) {
      const at = c.history.indexOf(k);
      expect(c.history.slice(Math.max(0, at - 1), at + 1), `"${k}" starts inside a word`).not.toMatch(/^\w\w$/);
      expect(c.history.slice(at + k.length - 1, at + k.length + 1), `"${k}" ends inside a word`).not.toMatch(/^\w\w$/);
    }
  });

  it("marks the longer piece when a shorter one starts it", () =>
    expect(render("Tilt is 5 degrees of dorsal tilt.", ["5 degrees", "5 degrees of dorsal tilt"]).marks).toEqual(["5 degrees of dorsal tilt"]));

  it("treats punctuation in a piece as plain text", () => {
    const history = "BP 120/80 (left arm), INR 1.5? Glucose 105.";
    expect(render(history, ["(left arm)", "1.5?"])).toEqual({ marks: ["(left arm)", "1.5?"], text: history });
  });
});
