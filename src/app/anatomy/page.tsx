import Link from "next/link";
import { RegionModes } from "@/components/AnatomyButton";
import { TopBar } from "@/components/Menu";
import { SharedTarget } from "@/components/Motion";
import { formatSize, HUB } from "@/lib/anatomy";
import { loadAnatomy, loadCredits } from "@/lib/content";

export const metadata = { title: "3D Identifier" };

/** 3D Identifier (specs/anatomy-3d.md): region list. Nothing 3D loads until a region is opened. */
export default function AnatomyHub() {
  const credits = loadCredits();
  const regions = loadAnatomy();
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
          Turn a model, tap its parts, then test yourself. A teaching model, not an exact copy of anyone. Practice only; nothing is recorded.
        </p>
      </header>
      {HUB.map((h) => {
        const region = regions.find((r) => r.region === h.region)!;
        // The skeleton opens other regions in the same viewer, so it needs their credits too.
        const shown = [region.region, ...region.structures.flatMap((s) => s.opens?.map((o) => o.region) ?? [])];
        const ids = regions.filter((r) => shown.includes(r.region)).map((r) => r.model.attributionId);
        return (
          <section key={h.title} aria-label={h.title} className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-lg font-semibold">{h.title}</h2>
            <p className="mt-1 mb-3 text-sm leading-snug text-muted">
              {h.blurb} ({formatSize(region.model.bytes)})
            </p>
            <RegionModes region={region.region} credits={Object.fromEntries(ids.map((id) => [id, credits[id]]))} exploreOnly={region.quiz.length === 0} />
          </section>
        );
      })}
    </main>
  );
}
