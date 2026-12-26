import Link from "next/link";
import { RegionModes } from "@/components/AnatomyButton";
import { TopBar } from "@/components/Menu";
import { SharedTarget } from "@/components/Motion";
import { formatSize, HUB, PREVIEW, WAITING } from "@/lib/anatomy";
import { loadAnatomy, loadCredits, loadPreviewAnatomy, showsPreview } from "@/lib/content";

export const metadata = { title: "3D Identifier" };

/** 3D Identifier (specs/anatomy-3d.md): region list. Nothing 3D loads until a region is opened. */
export default function AnatomyHub() {
  const credits = loadCredits();
  const regions = loadAnatomy();
  const preview = showsPreview() ? loadPreviewAnatomy() : [];
  const previewCredits = Object.fromEntries(preview.map((r) => [r.model.attributionId, credits[r.model.attributionId]]));
  const soon = HUB.filter((h) => !h.region);
  return (
    <main className="flex flex-col gap-5 px-4 pt-4 pb-6">
      <TopBar>
        <Link href="/" className="min-h-11 py-3 text-sm text-muted underline underline-offset-2">
          Home
        </Link>
      </TopBar>
      <header>
        <SharedTarget path="/anatomy" className="w-fit">
          <h1 className="text-2xl font-semibold">3D Identifier</h1>
        </SharedTarget>
        <p className="mt-1 text-muted">
          Turn a model, tap its parts, then test yourself. A teaching model under review, not an exact copy of anyone. Practice only; nothing is recorded.
        </p>
      </header>
      {HUB.map((h) => {
        const region = regions.find((r) => r.region === h.region);
        if (!region) return null;
        return (
          <section key={h.title} aria-label={h.title} className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-lg font-semibold">{h.title}</h2>
            <p className="mt-1 mb-3 text-sm leading-snug text-muted">{h.blurb}</p>
            <RegionModes region={region.region} credits={{ [region.model.attributionId]: credits[region.model.attributionId] }} />
          </section>
        );
      })}
      {preview.length > 0 && (
        <section aria-label="Preview, not released" className="flex flex-col gap-3">
          <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Preview, not released</h2>
          {PREVIEW.map((p) => {
            const r = preview.find((x) => x.region === p.region)!;
            return (
              <section key={p.region} aria-label={p.title} className="rounded-2xl border border-line bg-surface p-4">
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="mt-1 mb-3 text-sm leading-snug text-muted">
                  {r.donor!.label} {formatSize(r.model.bytes)}.
                </p>
                <RegionModes region={r.region} credits={previewCredits} exploreOnly={r.quiz.length === 0} />
              </section>
            );
          })}
          {WAITING.map((w) => (
            <p key={w.region} className="rounded-xl border border-dashed border-line p-3 text-muted">
              {w.title}: {w.why}
            </p>
          ))}
        </section>
      )}
      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Coming soon</h2>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {soon.map((h) => (
            <li key={h.title} className="flex min-h-11 items-center rounded-xl border border-dashed border-line px-3 text-muted">
              {h.title}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
