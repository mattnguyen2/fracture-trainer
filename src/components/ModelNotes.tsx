// Everything we say about how a 3D model was checked, on the credits page and nowhere else (Mathew, 2026-12-25).

import { isUnreviewed, type AnatomyRegion, type AnatomyStructure } from "@/lib/anatomy";

const tierNote = (s: AnatomyStructure) =>
  [
    s.tier === "C" && `${s.drawn ? "Drawn, not fully seen in the scan." : "Uncertain."} ${s.tierReason}`,
    s.tierCEdge && `One joint edge is uncertain. ${s.tierCEdge}`,
    s.tierCZone && `The paler parts are uncertain. ${s.tierCZone}`,
    s.variant && `${s.variant.label}. ${s.variant.note}`,
    s.holdsTierC,
    s.ghost && `${s.ghost.card} ${s.ghost.label}`,
  ]
    .filter(Boolean)
    .join(" ");

export function ModelNotes({ region }: { region: AnatomyRegion }) {
  const unreviewed = region.structures.filter(isUnreviewed);
  const noted = region.structures.map((s) => ({ s, note: tierNote(s) })).filter((x) => x.note);
  return (
    <section aria-label={region.title} className="rounded-control border border-line p-3 text-sm">
      <h3 className="font-semibold text-ink">{region.title}</h3>
      <p className="mt-1 text-ink">
        {region.donor
          ? "Source-checked \u00b7 Not expert-reviewed"
          : unreviewed.length > 0 && `Not expert-reviewed, and left out of the games: ${unreviewed.map((s) => s.name).join(", ")}.`}
      </p>
      {region.donor && <p className="mt-1 text-muted">{region.donor.label}</p>}
      {region.donor?.variant && (
        <p className="mt-1 text-muted">
          {region.donor.variant.label}. {region.donor.variant.note}
        </p>
      )}
      {region.limits && <p className="mt-1 text-muted">{region.limits}</p>}
      {Object.values(region.layerFiles ?? {}).map((f) => (
        <p key={f.src} className="mt-1 text-muted">
          {f.limits}
        </p>
      ))}
      {noted.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-muted">
          {noted.map(({ s, note }) => (
            <li key={s.id}>
              <span className="font-medium text-ink">{s.name}:</span> {note}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
