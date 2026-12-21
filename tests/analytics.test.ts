// Vercel Web Analytics: page views only, no learner data, never in the way offline.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pageViewOnly } from "@/lib/analytics";
import { swStrategy } from "@/lib/offline";

const SRC = join(__dirname, "..", "src");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");
const sources = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));

describe("what leaves the device", () => {
  it("cuts missed cases and answers from the address", () => {
    const o = "https://ft.example";
    for (const [from, to] of [
      ["/learn?review=ankle-weber-001,scaphoid-001", "/learn"],
      ["/learn?reveal=ankle-weber-001&a=1,2", "/learn"],
      ["/browse?pack=ankle-weber#cases", "/browse"],
      ["/walkthrough/garden-walker-mixed", "/walkthrough/garden-walker-mixed"],
    ]) {
      expect(pageViewOnly({ type: "pageview", url: o + from })).toEqual({ type: "pageview", url: o + to });
    }
  });

  it("drops custom events and anything unreadable", () => {
    expect(pageViewOnly({ type: "event", url: "https://ft.example/learn" })).toBeNull();
    expect(pageViewOnly({ type: "pageview", url: "not a url" })).toBeNull();
  });
});

describe("wiring", () => {
  it("is mounted once in the root layout, with the filter", () => {
    expect(read("app/layout.tsx").match(/<PageViews \/>/g)).toHaveLength(1);
    expect(read("components/PageViews.tsx")).toContain("<Analytics beforeSend={pageViewOnly} />");
  });

  it("only that component imports the package, and nothing calls track()", () => {
    const importers = sources.filter((f) => read(f).includes("@vercel/analytics"));
    expect(importers).toEqual([join("components", "PageViews.tsx")]);
    // The package is imported nowhere else, so track() could only come from here or window.va.
    expect(read("components/PageViews.tsx")).not.toMatch(/\btrack\b/);
    for (const f of sources) expect(read(f), f).not.toMatch(/window\.va\b|\bva\(/);
  });

  it("every screen carries the privacy line, and no screen still says nothing is sent", () => {
    expect(read("components/Disclaimer.tsx")).toContain("Page views are counted anonymously, without cookies.");
    for (const f of sources) expect(read(f), f).not.toMatch(/nothing (is )?sent anywhere/i);
  });
});

describe("offline", () => {
  const origin = "https://ft.example";
  const get = (path: string) => swStrategy({ method: "GET", mode: "no-cors", url: origin + path, origin, rsc: false });
  it("the worker never saves or answers for the analytics script", () => {
    expect(get("/_vercel/insights/script.js")).toBe("passthrough");
    expect(get("/3f9a1c/script.js")).toBe("passthrough");
    expect(get("/_next/static/chunks/abc.js")).toBe("cache-first");
  });
});
