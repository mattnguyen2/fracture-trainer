import { describe, expect, it } from "vitest";
import { filmsFor, hasPendingFilm, primaryFilmIndex, shippedAttributionIds } from "@/lib/films";
import type { Case } from "@/lib/types";

function makeCase(image: Partial<Case["image"]>, annotations: Case["reveal"]["annotations"] = []): Case {
  return {
    image: { src: "/images/a.webp", alt: "A", views: [], attributionId: "attr-0001", ...image },
    reveal: { annotations, scienceCard: {} as never, pearl: "" },
  } as unknown as Case;
}

describe("filmsFor", () => {
  it("no views: one unlabeled film from image, with view-less pins", () => {
    const films = filmsFor(makeCase({}, [{ x: 0.1, y: 0.2, label: "p" }]));
    expect(films).toHaveLength(1);
    expect(films[0]).toMatchObject({ label: null, src: "/images/a.webp", pending: false });
    expect(films[0].annotations).toHaveLength(1);
  });

  it("placeholder marker makes the film pending", () => {
    expect(filmsFor(makeCase({ attributionId: "placeholder-do-not-ship" }))[0].pending).toBe(true);
  });

  it("per-case pending-<case-id> marker also makes the film pending", () => {
    expect(filmsFor(makeCase({ attributionId: "pending-scaphoid-001" }))[0].pending).toBe(true);
    expect(filmsFor(makeCase({ attributionId: "attr-pending" }))[0].pending).toBe(false);
  });

  it("views: films in order, pins routed by view label, view-less pins on the primary film", () => {
    const c = makeCase(
      {
        src: "/images/lat.webp",
        views: [
          { label: "AP", src: "/images/ap.webp", alt: "AP", attributionId: "attr-0001" },
          { label: "lateral", src: "/images/lat.webp", alt: "Lat", attributionId: "placeholder-do-not-ship" },
        ],
      },
      [
        { x: 0.1, y: 0.1, label: "primary pin" },
        { x: 0.2, y: 0.2, label: "ap pin", view: "AP" },
      ],
    );
    const films = filmsFor(c);
    expect(films.map((f) => f.label)).toEqual(["AP", "lateral"]);
    expect(films.map((f) => f.pending)).toEqual([false, true]);
    expect(films[0].annotations.map((a) => a.label)).toEqual(["ap pin"]);
    expect(films[1].annotations.map((a) => a.label)).toEqual(["primary pin"]);
    expect(primaryFilmIndex(c, films)).toBe(1);
  });
});

describe("shippedAttributionIds (credits page coverage)", () => {
  it("includes view-only attributions, de-duplicates, and skips placeholders", () => {
    const a = makeCase({
      src: "/images/ap.webp",
      attributionId: "attr-0001",
      views: [
        { label: "AP", src: "/images/ap.webp", alt: "AP", attributionId: "attr-0001" },
        { label: "lateral", src: "/images/lat.webp", alt: "Lat", attributionId: "attr-0002" },
      ],
    });
    const b = makeCase({ attributionId: "placeholder-do-not-ship" });
    const c = makeCase({ attributionId: "attr-0003" });
    expect(shippedAttributionIds([a, b, c])).toEqual(["attr-0001", "attr-0002", "attr-0003"]);
  });

  it("hasPendingFilm is true when any view is still a placeholder", () => {
    const mixed = makeCase({
      views: [
        { label: "AP", src: "/images/a.webp", alt: "AP", attributionId: "attr-0001" },
        { label: "lateral", src: "/images/lat.webp", alt: "Lat", attributionId: "placeholder-do-not-ship" },
      ],
    });
    expect(hasPendingFilm(mixed)).toBe(true);
    expect(hasPendingFilm(makeCase({}))).toBe(false);
  });
});
