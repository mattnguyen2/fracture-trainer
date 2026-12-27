// The card and the list in the 3D viewer. Review status, donor, tiers and variants are not said here: they live on the
// credits page (ModelNotes). Kept apart from three.js so `npm run check:launch` can render them and check that.

import { formatSize, LAYERS, type AnatomyRegion, type AnatomyStructure } from "@/lib/anatomy";
import { SOURCES, type BoneDescription } from "@/lib/boneDescriptions";

interface CardProps {
  s: AnatomyStructure;
  region: AnatomyRegion;
  /** Body view: open a detailed region. */
  onOpen?: (region: string) => void;
  /** Games, after the answer: it names other bones. */
  about?: BoneDescription;
}

export function StructureCard({ s, region, onOpen, about }: CardProps) {
  const why = s.whyItMatters ?? about?.why?.text ?? (about ? null : "Name only. No sourced teaching point yet.");
  const cited = [about?.identify, about?.lookAlike, s.whyItMatters ? undefined : about?.why].flatMap((l) => l?.sources ?? []);
  const links = new Map([
    ...s.sources.map((label) => [label, region.sources.find((x) => x.label === label)?.url] as const),
    ...cited.map((id) => [SOURCES[id].label, SOURCES[id].url] as const),
  ]);
  return (
    <section data-testid="structure-card" className="rounded-sheet bg-sky/10 p-5 shadow-[0_0_32px_-8px] shadow-sky/50">
      <h3 className="text-lg font-semibold leading-snug text-sky">{s.name}</h3>
      {about && <p className="mt-1 leading-snug text-ink">{about.lookAlike.text}</p>}
      {why && <p className={`mt-1 leading-snug ${s.whyItMatters || about ? "text-ink" : "text-muted"}`}>{why}</p>}
      {s.shapeNote && <p className="mt-1 text-sm leading-snug text-ink">{s.shapeNote}</p>}
      {s.mirrored && <p className="mt-1 text-sm leading-snug text-ink">{s.mirrored}</p>}
      <p className="mt-2 text-xs text-muted">
        {[...links].map(([label, url], i) => (
          <span key={label}>
            {i > 0 && " · "}
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-sky underline">
              {label}
            </a>
          </span>
        ))}
      </p>
      {onOpen &&
        s.opens?.map((o) => (
          <button
            key={o.region}
            type="button"
            onClick={() => onOpen(o.region)}
            className="press mt-3 min-h-12 w-full rounded-full bg-raised px-4 font-medium active:bg-line"
          >
            {o.title} in detail ({formatSize(o.bytes)})
          </button>
        ))}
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
      <div key={l.id} className="mt-4">
        <h3 className="text-sm text-muted">{l.label}</h3>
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
