import Link from "next/link";
import { GameButtons, RegionCard } from "@/components/AnatomyButton";
import { TopBar } from "@/components/Menu";
import { SharedTarget } from "@/components/Motion";
import { formatSize, HUB, modelFiles, type AnatomyRegion, type HubEntry } from "@/lib/anatomy";
import { loadAnatomy, loadCredits } from "@/lib/content";

export const metadata = { title: "3D Identifier" };

/** 3D Identifier (specs/anatomy-3d.md): games, the skeleton, then regions in four groups. Nothing 3D loads until a region is opened. */
export default function AnatomyHub() {
  const credits = loadCredits();
  const regions = loadAnatomy();
  const regionOf = (id: string) => regions.find((r) => r.region === id)!;
  // The skeleton opens other regions in the same viewer, so it needs their credits too.
  const creditsFor = (r: AnatomyRegion) => {
    const shown = [r.region, ...r.structures.flatMap((s) => s.opens?.map((o) => o.region) ?? [])];
    return Object.fromEntries(modelFiles(regions.filter((x) => shown.includes(x.region))).map((m) => [m.attributionId, credits[m.attributionId]]));
  };
  const card = (h: HubEntry, image?: string) => {
    const r = regionOf(h.region);
    return <RegionCard key={h.region} region={h.region} title={h.title} blurb={h.blurb} size={formatSize(r.model.bytes)} image={image} credits={creditsFor(r)} />;
  };
  const games = regionOf(HUB.games.region);
  return (
    <main className="flex flex-col gap-8 px-gutter pt-4 lg:pt-8 pb-6">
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
      <section aria-label="Games" className="flex flex-col gap-3">
        <h2 className="text-sm text-muted">Games: {HUB.games.title}</h2>
        <GameButtons region={games.region} credits={creditsFor(games)} />
      </section>
      {card(HUB.hero, regionOf(HUB.hero.region).fallbackImage.src)}
      {HUB.groups.map((g) => (
        <section key={g.title} aria-label={g.title} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{g.title}</h2>
          <div className="rounded-sheet bg-surface/50 py-1 lg:grid lg:grid-cols-2">{g.regions.map((h) => card(h))}</div>
        </section>
      ))}
      <Link href="/attribution#models" className="min-h-11 py-3 text-sm text-sky underline underline-offset-2">
        3D model credits and limits
      </Link>
    </main>
  );
}
