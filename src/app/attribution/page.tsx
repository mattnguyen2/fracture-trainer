import Link from "next/link";
import { loadAttribution, loadCases } from "@/lib/content";
import { hasPendingFilm, shippedAttributionIds } from "@/lib/films";

export const metadata = { title: "Image credits · Fracture Classification Trainer" };

/**
 * Full credits for every film the app shows (primary images and every view). Case screens show
 * a film's credit only on the reveal, because source titles often name the diagnosis; this
 * page, linked from the footer on every screen, carries the complete attribution at all times.
 */
export default function AttributionPage() {
  const cases = loadCases();
  const byId = new Map(loadAttribution().map((r) => [r.attributionId, r]));
  const rows = shippedAttributionIds(cases).flatMap((id) => byId.get(id) ?? []);
  const pending = cases.filter(hasPendingFilm).length;
  return (
    <main className="flex flex-col gap-4 px-4 pt-6 pb-6">
      <Link href="/" className="min-h-11 py-3 text-sm text-zinc-400 underline underline-offset-2">
        Home
      </Link>
      <h1 className="text-2xl font-semibold">Image credits and licenses</h1>
      <p className="text-zinc-400">
        Every image is public domain, openly licensed, or an original drawing. Classification for teaching by
        Fracture Classification Trainer; no endorsement implied. Each case also shows its image credit after the
        answers are revealed.
      </p>
      {pending > 0 && (
        <p className="rounded-xl border border-dashed border-zinc-700 p-3 text-sm text-zinc-400">
          {pending} case image{pending === 1 ? " is" : "s are"} pending license check and not shown yet.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.attributionId} className="rounded-xl border border-zinc-800 p-3 text-sm [overflow-wrap:anywhere]">
            <p className="font-mono text-xs text-zinc-500">{r.file}</p>
            <p className="mt-1 text-zinc-200">
              &ldquo;{r.title}&rdquo; by {r.author}, via{" "}
              <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline">
                {r.sourceUrl}
              </a>
              , licensed under{" "}
              <a href={r.licenseUrl} target="_blank" rel="noopener noreferrer license" className="text-sky-400 underline">
                {r.license}
              </a>
              .
            </p>
            <p className="mt-1 text-zinc-400">Changes: {r.changes}.</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
