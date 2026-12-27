// The report email carries the case ID and app version and nothing about the user.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportLink } from "@/components/ReportLink";
import { TrustFooter } from "@/components/TrustFooter";
import { REPORT_EMAIL, reportHref } from "@/lib/report";

const src = (f: string) => readFileSync(join(__dirname, "../src", f), "utf8");

afterEach(() => vi.unstubAllEnvs());

describe("report a problem", () => {
  it("prefills exactly the case ID and app version", () => {
    vi.stubEnv("SW_VERSION", "abc123");
    const url = new URL(reportHref("ankle-weber-001"));
    expect(url.protocol + url.pathname).toBe(`mailto:${REPORT_EMAIL}`);
    expect([...url.searchParams.keys()]).toEqual(["subject", "body"]);
    expect(url.searchParams.get("subject")).toBe("FractureWise problem: ankle-weber-001");
    expect(url.searchParams.get("body")).toBe(
      "What is wrong?\r\n\r\n\r\nPlease do not include patient information.\r\n\r\nCase ID: ankle-weber-001\r\nApp version: abc123",
    );
  });

  it("encodes spaces as %20 and keeps an odd ID inside its own field", () => {
    const href = reportHref("a&bcc=x b");
    expect(href).not.toMatch(/[+ ]|&bcc=/);
    expect(new URL(href).searchParams.get("subject")).toBe("FractureWise problem: a&bcc=x b");
  });

  it("names the page when there is no case", () => {
    const body = new URL(reportHref()).searchParams.get("body");
    expect(body).toContain("Page: Image and 3D model credits");
    expect(body).not.toContain("Case ID");
  });

  it("is on every reveal and on the credits page", () => {
    const html = renderToStaticMarkup(createElement(TrustFooter, { caseId: "ankle-weber-001", sources: [], hasFilm: true }));
    expect(html).toContain(renderToStaticMarkup(createElement(ReportLink, { caseId: "ankle-weber-001" })));
    for (const f of ["components/CaseReveal.tsx", "app/walkthrough/[id]/WalkthroughSession.tsx", "app/compare/[id]/ComparePairView.tsx"])
      expect(src(f), f).toMatch(/<TrustFooter caseId=/);
    expect(src("app/attribution/page.tsx")).toContain("<ReportLink />");
  });
});
