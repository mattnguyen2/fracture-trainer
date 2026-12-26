// The parts of the 3D viewer that carry the release gate (specs/anatomy-3d-accuracy.md section 10). Kept apart from
// three.js so `npm run check:launch` can render them and look for the "Unreviewed" badge.

import { formatSize, isUnreviewed, LAYERS, type AnatomyRegion, type AnatomyStructure } from "@/lib/anatomy";

export function UnreviewedBadge() {
  return <span className="shrink-0 rounded-full border border-accent/60 bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">Unreviewed</span>;
}

/** Always on screen in the viewer. While review is pending it must never sound finished. */
export function ReviewBanner({ region }: { region: AnatomyRegion }) {
  return (
    <p className="mx-4 mt-1 text-xs leading-snug text-muted">
      <strong className="font-semibold text-accent">{region.reviewStatus === "pending" ? "Teaching model, under review." : "Teaching model."}</strong>{" "}
      {region.donor
        ? `${OWN_LABEL}. ${region.donor.label}`
        : region.structures.some(isUnreviewed) && "Parts marked Unreviewed still need an expert check and are left out of the games."}
    </p>
  );
}

/** Mathew, 2026-12-21. Says where a shape comes from. It does not replace the Unreviewed mark. */
const OWN_LABEL = "Source-checked \u00b7 Not expert-reviewed";

/** Tier C: whether the surface is drawn, or something else about the bone is uncertain. */
function TierFlag({ s }: { s: AnatomyStructure }) {
  if (s.tier !== "C") return null;
  return <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-ink">{s.drawn ? "Drawn" : "Uncertain"}</span>;
}

function OwnNotes({ s, region }: { s: AnatomyStructure; region: AnatomyRegion }) {
  const notes = [
    s.tier === "C" && `Explore only. ${s.drawn ? "Drawn, not seen in the scan. " : ""}${s.tierReason}`,
    s.tierCEdge && `One joint edge is uncertain. ${s.tierCEdge}`,
    s.holdsTierC,
    s.variant && `${s.variant.label}. ${s.variant.note}`,
    s.mirrored,
    s.ghost && `${s.ghost.card} ${s.ghost.label}`,
  ].filter(Boolean);
  return (
    <>
      <p className="mt-2 text-sm font-medium text-ink">{OWN_LABEL}</p>
      <p className="mt-1 text-sm leading-snug text-muted">{s.ghost ? "Donor: Visible Human Male" : `Donor: ${region.donor!.id}`}</p>
      {notes.map((n) => (
        <p key={String(n)} className="mt-1 text-sm leading-snug text-ink">
          {n}
        </p>
      ))}
    </>
  );
}

interface CardProps {
  s: AnatomyStructure;
  region: AnatomyRegion;
  /** Body view: open a detailed region. */
  onOpen?: (region: string) => void;
}

export function StructureCard({ s, region, onOpen }: CardProps) {
  const unreviewed = isUnreviewed(s);
  return (
    <section data-testid="structure-card" className="rounded-2xl border border-sky/50 bg-sky/10 p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold leading-snug text-sky">{s.name}</h3>
        <span className="flex shrink-0 gap-1">
          <TierFlag s={s} />
          {unreviewed && <UnreviewedBadge />}
        </span>
      </div>
      <p className={`mt-1 leading-snug ${s.whyItMatters ? "text-ink" : "text-muted"}`}>{s.whyItMatters ?? "Name only. No sourced teaching point yet."}</p>
      {region.donor && <OwnNotes s={s} region={region} />}
      {unreviewed && <p className="mt-2 text-sm leading-snug text-accent">No expert has checked its shape or position in this model yet.</p>}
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
                className={`flex min-h-11 w-full items-center justify-between gap-3 text-left ${selected === s.id ? "font-semibold text-sky" : "text-ink"}`}
              >
                {s.name}
                <span className="flex shrink-0 gap-1">
                  <TierFlag s={s} />
                  {isUnreviewed(s) && <UnreviewedBadge />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  });
}
