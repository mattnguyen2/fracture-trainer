import Link from "next/link";
import { TopBar } from "@/components/Menu";
import { ModelNotes } from "@/components/ModelNotes";
import { APP_NAME } from "@/lib/brand";
import { OWN_LICENSE } from "@/lib/attribution";
import { loadAnatomy, loadAttribution, loadCases, loadPreviewAnatomy, loadWaitingAnatomy, showsPreview } from "@/lib/content";
import { hasPendingFilm, shippedAttributionIds } from "@/lib/films";

export const metadata = { title: "Image credits" };

/**
 * Full credits for every film the app shows (primary images and every view). Case screens show
 * a film's credit only on the reveal, because source titles often name the diagnosis; this
 * page, linked from the footer on every screen, carries the complete attribution at all times.
 */
export default function AttributionPage() {
  const cases = loadCases();
  const byId = new Map(loadAttribution().map((r) => [r.attributionId, r]));
  const models = [...loadAnatomy(), ...(showsPreview() ? loadPreviewAnatomy() : [])];
  const ids = [...shippedAttributionIds(cases), ...models.map((r) => r.model.attributionId)];
  const rows = ids.flatMap((id) => byId.get(id) ?? []);
  const pending = cases.filter(hasPendingFilm).length;
  return (
    <main className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <TopBar>
        <Link href="/" className="min-h-11 py-3 text-sm text-muted underline underline-offset-2">
          Home
        </Link>
      </TopBar>
      <h1 className="text-2xl font-semibold">Image and 3D model credits</h1>
      <p className="text-muted">
        Every image and 3D model is public domain, openly licensed, or an original drawing. Classification for teaching by
        {` ${APP_NAME}`}; no endorsement implied. Each case also shows its image credit after the
        answers are revealed.
      </p>
      {pending > 0 && (
        <p className="rounded-xl border border-dashed border-line p-3 text-sm text-muted">
          {pending} case image{pending === 1 ? " is" : "s are"} pending license check and not shown yet.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.attributionId} className="rounded-xl border border-line p-3 text-sm [overflow-wrap:anywhere]">
            <p className="font-mono text-xs text-muted">{r.file}</p>
            <p className="mt-1 text-ink">
              &ldquo;{r.title}&rdquo; by {r.author}, via{" "}
              <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky underline">
                {r.sourceUrl}
              </a>
              {r.license === OWN_LICENSE ? (
                `. ${r.license}.`
              ) : (
                <>
                  , licensed under{" "}
                  <a href={r.licenseUrl} target="_blank" rel="noopener noreferrer license" className="text-sky underline">
                    {r.license}
                  </a>
                  .
                </>
              )}
            </p>
            <p className="mt-1 text-muted">Changes: {r.changes}.</p>
          </li>
        ))}
      </ul>
      <section id="models" className="flex scroll-mt-4 flex-col gap-3">
        <h2 className="text-lg font-semibold">How the 3D models were checked</h2>
        <p className="text-sm text-muted">
          No expert has reviewed these models for {APP_NAME}.
          {models.some((r) => r.donor) && " Source-checked means compared with the scan data the shape was made from. Paler parts are drawn or uncertain."}
        </p>
        {[...models, ...(showsPreview() ? loadWaitingAnatomy() : [])].map((r) => (
          <ModelNotes key={r.region} region={r} />
        ))}
      </section>
    </main>
  );
}
