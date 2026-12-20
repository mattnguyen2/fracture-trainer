import { notFound } from "next/navigation";
import { loadCases, loadCredits, loadPacks, loadReferences } from "@/lib/content";
import { referenceHref } from "@/lib/reference";
import { StudyCase } from "./StudyCase";

/** Every case is prerendered, so study pages work offline and are bookmarkable. */
export function generateStaticParams() {
  return loadCases().map((c) => ({ id: c.id }));
}

async function find(params: Promise<{ id: string }>) {
  const { id } = await params;
  const cases = loadCases();
  const c = cases.find((x) => x.id === id);
  if (!c) return null;
  const inPack = cases.filter((x) => x.pack === c.pack);
  const pack = loadPacks().find((p) => p.id === c.pack)!;
  return { c, inPack, pack };
}

// Title names the pack, never the answer.
export async function generateMetadata({ params }: PageProps<"/browse/case/[id]">) {
  const found = await find(params);
  if (!found) return { title: "Case not found" };
  const n = found.inPack.indexOf(found.c) + 1;
  return { title: `${found.pack.title} case ${n} · Browse` };
}

export default async function StudyPage({ params }: PageProps<"/browse/case/[id]">) {
  const found = await find(params);
  if (!found) notFound();
  const { c, inPack, pack } = found;
  const i = inPack.indexOf(c);
  return (
    <StudyCase
      c={c}
      pack={pack}
      position={{ index: i, total: inPack.length, prev: inPack[i - 1]?.id ?? null, next: inPack[i + 1]?.id ?? null }}
      credits={loadCredits()}
      reference={(() => {
        const r = loadReferences().find((x) => x.pack === c.pack);
        return r ? { href: referenceHref(r.slug), system: r.system } : null;
      })()}
    />
  );
}
