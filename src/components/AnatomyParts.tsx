// The card and the list in the 3D viewer. Review status, donor, tiers and variants are not said here: they live on the
// credits page (ModelNotes). Kept apart from three.js so `npm run check:launch` can render them and check that.

import { formatSize, LAYERS, type AnatomyRegion, type AnatomyStructure } from "@/lib/anatomy";

interface CardProps {
  s: AnatomyStructure;
  region: AnatomyRegion;
  /** Body view: open a detailed region. */
  onOpen?: (region: string) => void;
}

export function StructureCard({ s, region, onOpen }: CardProps) {
  return (
    <section data-testid="structure-card" className="rounded-2xl border border-sky/50 bg-sky/10 p-4">
      <h3 className="text-lg font-semibold leading-snug text-sky">{s.name}</h3>
      <p className={`mt-1 leading-snug ${s.whyItMatters ? "text-ink" : "text-muted"}`}>{s.whyItMatters ?? "Name only. No sourced teaching point yet."}</p>
      {s.mirrored && <p className="mt-1 text-sm leading-snug text-ink">{s.mirrored}</p>}
      <p className="mt-2 text-xs text-muted">
        {s.sources.map((label, i) => (
          <span key={label}>
            {i > 0 && " · "}
            <a href={region.sources.find((x) => x.label === label)?.url} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-sky underline">
              {label}
            </a>
          </span>
        ))}
      </p>
      {onOpen &&
        s.opens?.map((o) =>
          o.waiting ? (
            <p key={o.region} className="mt-2 text-sm text-muted">
              {o.waiting}
            </p>
          ) : (
            <button
              key={o.region}
              type="button"
              onClick={() => onOpen(o.region)}
              className="press mt-2 min-h-12 w-full rounded-xl border border-line px-4 font-medium active:bg-raised"
            >
              {o.title} in detail ({formatSize(o.bytes!)})
            </button>
          ),
        )}
    </section>
  );
}

interface ListProps {
  region: AnatomyRegion;
  selected: string | null;
  onSelect: (s: AnatomyStructure) => void;
}

/** Every structure by layer: the way in without dragging, and without WebGL. */
export function StructureList({ region, selected, onSelect }: ListProps) {
  return LAYERS.map((l) => {
    const items = region.structures.filter((s) => s.layer === l.id);
    return items.length ? (
      <div key={l.id} className="mt-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{l.label}</h3>
        <ul>
          {items.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={selected === s.id}
                onClick={() => onSelect(s)}
                className={`flex min-h-11 w-full items-center text-left ${selected === s.id ? "font-semibold text-sky" : "text-ink"}`}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  });
}
