// Content gate (specs/case-flow.md §1, §8): every pack in content/cases must pass,
// and broken content must fail loudly.
/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate cases into deliberately invalid shapes */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAttribution } from "@/lib/attribution";
import { shippedAttributionIds } from "@/lib/films";
import type { Case } from "@/lib/types";
import { noFilmCases, pendingImageCases, unattributedImages, validatePacks, type PackFile, type ValidationContext } from "@/lib/validateCases";

const ROOT = join(__dirname, "..");
const CASES_DIR = join(ROOT, "content/cases");
const schema = JSON.parse(readFileSync(join(CASES_DIR, "case.schema.json"), "utf8"));
const attribution = parseAttribution(readFileSync(join(ROOT, "ATTRIBUTION.md"), "utf8"));
const manifestPacks: string[] = JSON.parse(readFileSync(join(ROOT, "content/packs.json"), "utf8")).packs.map(
  (p: { id: string }) => p.id,
);
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(CASES_DIR, f), "utf8")) }));

const ctx: ValidationContext = {
  schema,
  attribution,
  manifestPacks,
  publicFileExists: (src) => existsSync(join(ROOT, "public", src)),
};

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? listFiles(p) : [p];
  });
}

describe("content/cases", () => {
  it("every pack passes schema and cross-file checks", () => {
    const errors = validatePacks(packs, ctx);
    expect(errors, `Content errors:\n${errors.join("\n")}`).toEqual([]);
  });

  it("every starter, wave 2 and wave 3 type has at least one case", () => {
    const types = packs.flatMap((p) => (p.data as Array<{ fractureType: string }>).map((c) => c.fractureType));
    expect(new Set(types)).toEqual(
      new Set([
        // starter pack
        "distal-radius", "ankle", "femoral-neck", "proximal-humerus", "clavicle",
        // wave 2
        "tibial-plateau", "intertrochanteric-hip", "scaphoid", "physis", "open-fracture",
        // wave 3
        "supracondylar-humerus", "humeral-shaft", "monteggia", "galeazzi", "fifth-metatarsal",
      ]),
    );
  });

  it("one fractureType per pack (dashboard rows and daily-set mixing group by it)", () => {
    for (const p of packs) {
      const types = new Set((p.data as Array<{ fractureType: string }>).map((c) => c.fractureType));
      expect(types.size, p.name).toBe(1);
    }
  });

  it("reports cases whose image is still pending license check (launch blocker, see npm run check:launch)", () => {
    const pending = pendingImageCases(packs);
    if (pending.length) console.info(`${pending.length} case(s) still use placeholder-do-not-ship images`);
    expect(Array.isArray(pending)).toBe(true);
  });

  it("every image under public/images has an ATTRIBUTION.md row", () => {
    const imgDir = join(ROOT, "public/images");
    const srcs = listFiles(imgDir).map((p) => p.slice(join(ROOT, "public").length));
    expect(unattributedImages(srcs, attribution)).toEqual([]);
  });

  it("every shipped film's credit row is complete: license URL and real changes (no TBD)", () => {
    const rows = new Map(attribution.map((r) => [r.attributionId, r]));
    const ids = shippedAttributionIds(packs.flatMap((p) => p.data as Case[]));
    for (const id of ids) {
      const r = rows.get(id);
      expect(r, `${id} row`).toBeDefined();
      expect(r!.licenseUrl, `${id} license URL`).toMatch(/^https:\/\//);
      expect(r!.changes, `${id} changes`).not.toMatch(/TBD/i);
      if (/BY-SA/.test(r!.license)) expect(r!.changes, `${id} SA note`).toMatch(/CC BY-SA/);
    }
  });

  it("user-facing case text has no em dashes (CLAUDE.md tone rule)", () => {
    for (const p of packs) expect(JSON.stringify(p.data), `${p.name}.json`).not.toContain("\u2014");
  });
});

describe("validator fails loudly on broken content", () => {
  const good = packs[0];
  // Give the case under test a real attribution row (the ATTRIBUTION.md example row) so the
  // cross-file checks run; placeholder-do-not-ship cases skip them by design.
  const withRealImage = (c: any) => {
    c.image.attributionId = "attr-0001";
    c.image.src = "/images/example.webp";
    c.image.views = []; // single-image fixture, independent of the real case's views
  };
  const ctxWithExample: ValidationContext = {
    ...ctx,
    publicFileExists: (src) => src === "/images/example.webp" || ctx.publicFileExists(src),
  };
  const mutate = (fn: (c: any) => void): PackFile[] => {
    const data = structuredClone(good.data) as any[];
    withRealImage(data[0]);
    fn(data[0]);
    return [...packs.filter((p) => p !== good), { name: good.name, data }];
  };
  const errorsFor = (fn: (c: any) => void) => validatePacks(mutate(fn), ctxWithExample).join("\n");

  it("baseline: the mutated fixture is valid before breaking it", () => expect(errorsFor(() => {})).toBe(""));

  it("missing sources", () => expect(errorsFor((c) => delete c.sources)).toMatch(/sources/));
  it("empty sources", () => expect(errorsFor((c) => (c.sources = []))).toMatch(/sources/));
  it("source without a URL", () => expect(errorsFor((c) => (c.sources[0].url = "see textbook"))).toMatch(/url/));
  it("missing attributionId", () => expect(errorsFor((c) => delete c.image.attributionId)).toMatch(/attributionId/));
  it("attributionId with no ATTRIBUTION.md row", () =>
    expect(errorsFor((c) => (c.image.attributionId = "attr-zz99"))).toMatch(/no row in ATTRIBUTION\.md/));
  it("attribution row for a different file", () =>
    expect(errorsFor((c) => (c.image.src = "/images/other.webp"))).toMatch(/is for/));
  it("image file missing", () =>
    expect(validatePacks(mutate(() => {}), ctx).join("\n")).toMatch(/not found/));
  it("unknown marker instead of an attribution id", () =>
    expect(errorsFor((c) => (c.image.attributionId = "placeholder"))).toMatch(/attributionId/));
  it("placeholder marker skips row and file checks", () =>
    expect(errorsFor((c) => (c.image = { ...c.image, attributionId: "placeholder-do-not-ship", src: "/images/x.webp" }))).toBe(""));
  it("correctIndex out of range", () => expect(errorsFor((c) => (c.questions[1].correctIndex = 4))).toMatch(/correctIndex|maximum/));
  it("correctIndex missing", () => expect(errorsFor((c) => delete c.questions[2].correctIndex)).toMatch(/correctIndex/));
  it("duplicate options (two 'correct' answers)", () =>
    expect(errorsFor((c) => (c.questions[1].options[2] = c.questions[1].options[1]))).toMatch(/duplicate/));
  it("questions out of order", () =>
    expect(errorsFor((c) => c.questions.reverse())).toMatch(/questions\/0\/kind|constant/));
  it("science card row missing", () => expect(errorsFor((c) => delete c.reveal.scienceCard.missRisk)).toMatch(/missRisk/));
  it("annotation outside the image", () => expect(errorsFor((c) => c.reveal.annotations.push({ x: 1.4, y: 0.5, label: "off image" }))).toMatch(/annotations\/0\/x/));
  it("pin tolerance too wide to grade", () => expect(errorsFor((c) => c.reveal.annotations.push({ x: 0.5, y: 0.5, label: "pin", radius: 0.6 }))).toMatch(/must be <= 0.3/));
  it("unknown pin kind", () => expect(errorsFor((c) => c.reveal.annotations.push({ x: 0.5, y: 0.5, label: "pin", kind: "fracture" }))).toMatch(/annotations\/0\/kind/));
  it("pack field not matching file", () => expect(errorsFor((c) => (c.pack = "other-pack"))).toMatch(/does not match/));
  it("unknown field (typo)", () => expect(errorsFor((c) => (c.pearll = "x"))).toMatch(/additional properties/));
  it("duplicate id across packs", () => {
    const other = packs[1];
    const id = (other.data as any[])[0].id;
    expect(errorsFor((c) => (c.id = id))).toMatch(/duplicate id/);
  });
  describe("image views", () => {
    const twoViews = (c: any) => {
      c.image.views = [
        { label: "AP", src: "/images/example.webp", alt: "AP view", attributionId: "attr-0001" },
        { label: "lateral", src: "/images/lateral.webp", alt: "Lateral view", attributionId: "placeholder-do-not-ship" },
      ];
    };
    it("a primary view plus a pending view is valid", () => expect(errorsFor(twoViews)).toBe(""));
    it("old-style string views fail", () => expect(errorsFor((c) => (c.image.views = ["mortise"]))).toMatch(/views\/0/));
    it("view missing src", () =>
      expect(errorsFor((c) => (twoViews(c), delete c.image.views[1].src))).toMatch(/views\/1.*src/));
    it("image.src not among views", () =>
      expect(errorsFor((c) => (twoViews(c), (c.image.views[0].src = "/images/ap2.webp")))).toMatch(/not one of image.views/));
    it("duplicate view labels", () =>
      expect(errorsFor((c) => (twoViews(c), (c.image.views[1].label = "AP")))).toMatch(/duplicate view labels/));
    it("view with no attribution row", () =>
      expect(errorsFor((c) => (twoViews(c), (c.image.views[1].attributionId = "attr-zz99")))).toMatch(/lateral\.webp\) has no row/));
    it("annotation on an unknown view", () =>
      expect(
        errorsFor((c) => (twoViews(c), c.reveal.annotations.push({ x: 0.5, y: 0.5, label: "pin", view: "oblique" }))),
      ).toMatch(/not in image.views/));
    it("a pending view counts toward the launch check", () => {
      const data = structuredClone(good.data) as any[];
      withRealImage(data[0]);
      twoViews(data[0]);
      expect(pendingImageCases([{ name: good.name, data }])).toContain(data[0].id);
    });
  });

  describe("deliberate no-film case", () => {
    const noFilm = (c: any) => {
      c.image = {
        noFilm: { label: "Radiographs read as normal", detail: "No film is shown for this case." },
        alt: "No film shown",
        views: [],
      };
      c.reveal.annotations = [];
    };
    it("a no-film case is valid", () => expect(errorsFor(noFilm)).toBe(""));
    it("is not counted as pending by the launch check", () => {
      const data = structuredClone(good.data) as any[];
      noFilm(data[0]);
      expect(pendingImageCases([{ name: good.name, data }])).not.toContain(data[0].id);
      expect(noFilmCases([{ name: good.name, data }])).toEqual([data[0].id]);
    });
    it("no-film panel without a label", () => expect(errorsFor((c) => (noFilm(c), delete c.image.noFilm.label))).toMatch(/image/));
    it("no-film case cannot also carry a film", () =>
      expect(errorsFor((c) => (noFilm(c), (c.image.src = "/images/example.webp")))).toMatch(/image/));
    it("no-film case cannot have views", () =>
      expect(
        errorsFor((c) => (noFilm(c), c.image.views.push({ label: "AP", src: "/images/example.webp", alt: "AP", attributionId: "attr-0001" }))),
      ).toMatch(/image/));
    it("no-film case cannot have annotation pins", () =>
      expect(errorsFor((c) => (noFilm(c), c.reveal.annotations.push({ x: 0.5, y: 0.5, label: "pin" })))).toMatch(/no-film case cannot have annotations/));
  });

  describe("reveal-only teaching image", () => {
    const teaching = (c: any) => {
      c.reveal.teachingImage = {
        label: "Teaching image, not this patient",
        caption: "Another patient.",
        src: "/images/example.webp",
        alt: "MRI",
        attributionId: "attr-0001",
      };
      c.image.src = "/images/q.webp";
      c.image.attributionId = "placeholder-do-not-ship";
    };
    it("a licensed teaching image is valid", () => expect(errorsFor(teaching)).toBe(""));
    it("teaching image with no attribution row", () =>
      expect(errorsFor((c) => (teaching(c), (c.reveal.teachingImage.attributionId = "attr-zz99")))).toMatch(/no row in ATTRIBUTION\.md/));
    it("teaching image cannot use a placeholder marker", () =>
      expect(errorsFor((c) => (teaching(c), (c.reveal.teachingImage.attributionId = "placeholder-do-not-ship")))).toMatch(/teachingImage/));
    it("teaching image without a label", () =>
      expect(errorsFor((c) => (teaching(c), delete c.reveal.teachingImage.label))).toMatch(/label/));
    it("teaching image cannot also be a question film", () =>
      expect(errorsFor((c) => (teaching(c), (c.image.src = "/images/example.webp"), (c.image.attributionId = "attr-0001")))).toMatch(
        /must be reveal-only/,
      ));
  });

  it("pack not in content/packs.json", () =>
    expect(validatePacks(packs, { ...ctx, manifestPacks: manifestPacks.slice(1) }).join("\n")).toMatch(
      /not listed in content\/packs\.json/,
    ));
});

describe("attribution rows covering several files (views cropped from one figure)", () => {
  const md = [
    "| attr-0901 | /images/x-ap.webp, /images/x-lat.webp | Fig. 1 | A | https://e.org | CC BY 4.0 | https://cc.org | Split into views | R | 2026-12-19 |",
    "| attr-0902 | /images/y.webp | Fig. 2 | B | https://e.org | CC BY 4.0 | https://cc.org | None | R | 2026-12-19 |",
  ].join("\n");
  const rows = parseAttribution(md);

  it("parses one path or a comma-separated list", () => {
    expect(rows[0].files).toEqual(["/images/x-ap.webp", "/images/x-lat.webp"]);
    expect(rows[1].files).toEqual(["/images/y.webp"]);
  });

  it("counts every listed file as attributed, and only exact paths", () => {
    expect(unattributedImages(["/images/x-ap.webp", "/images/x-lat.webp", "/images/y.webp"], rows)).toEqual([]);
    expect(unattributedImages(["/images/x.webp", "/images/x-ap"], rows)).toEqual(["/images/x.webp", "/images/x-ap"]);
  });
});
