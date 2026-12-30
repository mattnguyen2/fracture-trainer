import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Credit } from "@/components/Credit";
import { OWN_LICENSE } from "@/lib/attribution";
import { loadAttribution, loadCases, loadCredits } from "@/lib/content";
import { shippedAttributionIds } from "@/lib/films";

describe("reveal credit line", () => {
  const html = (id: string) => renderToStaticMarkup(createElement(Credit, { text: loadCredits()[id] })).replaceAll("&amp;", "&");
  const rows = loadAttribution();

  it("links the source and the license, whole, for every film shown", () => {
    for (const id of shippedAttributionIds(loadCases())) {
      const r = rows.find((x) => x.attributionId === id)!;
      expect(html(id), id).toContain(`href="${r.sourceUrl}"`);
      expect(html(id), id).toContain(`href="${r.licenseUrl}"`);
    }
  });

  it("gives our own models no license link", () => {
    const own = rows.find((r) => r.license === OWN_LICENSE)!;
    expect(loadCredits()[own.attributionId]).not.toContain("licensed under");
  });
});
