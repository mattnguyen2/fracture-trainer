import { notFound } from "next/navigation";
import { loadCases, loadComparePairs, loadCredits, loadReferences } from "@/lib/content";
import { referenceHref } from "@/lib/reference";
import { ComparePairView } from "./ComparePairView";

export function generateStaticParams() {
  return loadComparePairs().map((p) => ({ id: p.id }));
}

async function find(params: Promise<{ id: string }>) {
  const { id } = await params;
  const pairs = loadComparePairs();
  const index = pairs.findIndex((p) => p.id === id);
  return index < 0 ? null : { pairs, index, pair: pairs[index] };
}

// Title is the pair's index only: pair titles name the categories being compared.
export async function generateMetadata({ params }: PageProps<"/compare/[id]">) {
  const f = await find(params);
  return { title: f ? `Pair ${f.index + 1} · Compare` : "Pair not found" };
}

export default async function ComparePairPage({ params }: PageProps<"/compare/[id]">) {
  const f = await find(params);
  if (!f) notFound();
  const all = loadCases();
  const [a, b] = f.pair.caseIds.map((id) => all.find((c) => c.id === id)!);
  const next = f.pairs[f.index + 1];
  const ref = loadReferences().find((r) => r.pack === a.pack);
  return (
    <ComparePairView
      pair={f.pair}
      cases={[a, b]}
      credits={loadCredits()}
      position={{ index: f.index, total: f.pairs.length, next: next?.id ?? null }}
      nextFilms={next?.caseIds.map((id) => all.find((c) => c.id === id)!.image.src ?? "") ?? []}
      reference={ref ? { href: referenceHref(ref.slug), system: ref.system } : null}
    />
  );
}
