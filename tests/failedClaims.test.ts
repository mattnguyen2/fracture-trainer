// Claims that failed verification in specs/treatment-reference.md must not reach learners.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const CONTENT = join(__dirname, "..", "content");
const FAILED: [string, RegExp][] = [
  ["traction equals pinning (1.3)", /\btraction\b[^.]*\b(equals?|equivalent|as good as|matches|same as)\b[^.]*\b(pin(s|ning)?|k-?wires?)\b|\b(pin(s|ning)?|k-?wires?)\b[^.]*\b(equals?|equivalent|as good as|matches|same as)\b[^.]*\btraction\b/i],
  ["malunion prevalence as a risk (row 20)", /\bmalunion\b[^.]*\b0\.[34]\d?\s?%|\b0\.3\s?(%\s?)?(to|-|–)\s?0\.4\s?%/i],
  ["ISS / NISS cutoffs (row 16)", /\bN?ISS\b|\binjury severity score/i],
];
const strings = (x: unknown): string[] =>
  typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(strings) : [];
const files = readdirSync(CONTENT, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".json"));

it("the patterns catch the claims as pasted", () => {
  const pasted = ["Supracondylar traction equals pinning.", "Malunion prevalence 0.3 to 0.4% in adults", "Early definitive at ISS under 36 or NISS under 40"];
  pasted.forEach((s, i) => expect(s).toMatch(FAILED[i][1]));
});

it.each(FAILED)("no live content teaches: %s", (_, re) => {
  expect(files.length).toBeGreaterThan(20);
  const hits = files.flatMap((f) => strings(JSON.parse(readFileSync(join(CONTENT, f), "utf8"))).filter((s) => re.test(s)).map((s) => `${f}: ${s}`));
  expect(hits).toEqual([]);
});
