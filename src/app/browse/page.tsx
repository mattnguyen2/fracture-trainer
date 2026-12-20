import { loadCases, loadPacks, loadReferences } from "@/lib/content";
import { BrowseLibrary } from "./BrowseLibrary";

export const metadata = {
  title: "Browse",
  description: "Fracture classification references (criteria, pearls, pitfalls, sources) and every case by pack.",
};

export default function BrowsePage() {
  const references = loadReferences().map((r) => ({ slug: r.slug, title: r.title, system: r.system, pack: r.pack }));
  return <BrowseLibrary cases={loadCases()} packs={loadPacks()} references={references} />;
}
