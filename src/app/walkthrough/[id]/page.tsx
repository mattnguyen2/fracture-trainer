import { notFound } from "next/navigation";
import { loadCases, loadCredits, loadWalkthroughs } from "@/lib/content";
import { WalkthroughSession } from "./WalkthroughSession";

export function generateStaticParams() {
  return loadWalkthroughs().map((w) => ({ id: w.id }));
}

async function find(params: Promise<{ id: string }>) {
  const { id } = await params;
  const w = loadWalkthroughs().find((x) => x.id === id);
  if (!w) return null;
  const c = loadCases().find((x) => x.id === w.caseId);
  return c ? { w, c } : null;
}

export async function generateMetadata({ params }: PageProps<"/walkthrough/[id]">) {
  const f = await find(params);
  return { title: f ? `${f.w.title} · Walkthrough` : "Walkthrough not found" };
}

export default async function WalkthroughPage({ params }: PageProps<"/walkthrough/[id]">) {
  const f = await find(params);
  if (!f) notFound();
  return <WalkthroughSession w={f.w} c={f.c} credits={loadCredits()} />;
}
