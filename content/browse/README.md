# Browse reference JSON — schema

One file per classification system, consumed by the Browse mode
(`specs/case-flow.md` §5: criteria table, schematic, classic example case
links, pearls, sources; bookmarkable route `/browse/<slug>`).

Files: `distal-radius.json`, `weber.json`, `garden.json`, `neer.json`,
`allman.json`, and wave 2: `schatzker.json`, `ao-ota-intertrochanteric.json`,
`herbert.json`, `salter-harris.json`, `gustilo-anderson.json`, and wave 3:
`gartland.json`, `ao-ota-humeral-shaft.json`, `bado.json`, `galeazzi.json`,
`lawrence-botte.json`.

## Schema (identical structure in every file)

```jsonc
{
  "system": "string — classification system name",
  "slug": "string — route slug, matches filename without .json",
  "title": "string — page title",
  "fractureType": "string — dashboard grouping key, matches case fractureType",
  "pack": "string — case pack id, matches case pack",
  "overview": "string — 1 paragraph: what the system sorts by and what drives decisions",
  "keyFacts": { "…": "system-specific thresholds/definitions; values string or string[]" },
  "criteriaTable": {
    "columns": [ { "key": "camelCaseField", "label": "Display label" } ],
    "rows": [
      {
        "classification": "string — row name, always first column",
        "<columnKey>": "string — one structured field per column; no prose blobs",
        "sourceLabels": ["string — >=2 labels, each exactly matching a sources[].label"]
      }
    ]
  },
  "discriminators": ["string — how to tell adjacent classes apart on a film"],
  "pearls": ["string — management / exam pearls"],
  "pitfalls": ["string — common misses and overstatements"],
  "schematic": {
    "description": "string — what the schematic diagram should show (art TBD)",
    "labels": ["string — labels the diagram must carry"]
  },
  "exampleCaseIds": ["string — linkable case ids; licensed images only"],
  "exampleCases": [
    { "id": "string", "classification": "string",
      "imageStatus": "licensed | placeholder-do-not-ship",
      "note": "string — license / flag detail from images-candidates/MANIFEST.md" }
  ],
  "uncertainties": ["string — claims that vary across sources, stated honestly"],
  "sources": [ { "label": "string", "url": "https://…" } ]
}
```

## Rules

- **Table rendering:** render `criteriaTable.columns` in order; for each row,
  render `row[column.key]`. Every row has a value for every column key.
  Column sets differ per system (the discriminating fields differ), but the
  column/row structure is identical.
- **Sources:** every criteria row carries `sourceLabels` with at least two
  entries, each exactly matching a top-level `sources[].label`, so each
  classification is supportable by ≥2 listed sources. URLs were copied from
  search/fetch results at authoring time (Dec 19, 2026), never constructed.
- **Example cases:** `exampleCaseIds` contains only cases whose images are
  licensed. As of Dec 19, 2026 all 15 starter cases are licensed, including
  `distal-radius-003` (French et al., Cureus 2021, CC BY 4.0) and
  `clavicle-allman-003` (Pokle et al., Cureus 2024, CC BY 4.0; its earlier
  stem/explanation contradiction is fixed), so both are linkable example
  cases. Any future unlicensed case must stay out of `exampleCaseIds` and
  carry `imageStatus: "placeholder-do-not-ship"` in `exampleCases` until a
  licensed image lands.
- **Uncertainties:** where sources disagree (thresholds, proportions,
  frequencies), the JSON gives a range and records the disagreement in
  `uncertainties` instead of picking a single number silently.
- **Clinical framing:** management fields are educational implications
  ("usually", "discussed", "shared decision"), not directives for an
  individual patient. Keep the app disclaimer on Browse pages.

## Validation

```bash
python3 -c "import json,glob; [json.load(open(f)) for f in glob.glob('content/browse/*.json')]; print('ok')"
```

Plus schema checks: required top-level keys present, every row has all
column keys, every `sourceLabels` entry resolves to `sources[].label` with
≥2 per row, and every `exampleCaseIds` entry exists in `content/cases/`.
