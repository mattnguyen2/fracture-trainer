import Link from "next/link";
import { creditLine, PLACEHOLDER_ATTRIBUTION } from "@/lib/attribution";
import { loadAttribution, loadCases } from "@/lib/content";

export const metadata = { title: "Image credits · Fracture Classification Trainer" };

export default function AttributionPage() {
  const cases = loadCases();
  const used = new Set(cases.map((c) => c.image.attributionId));
  const pending = cases.filter((c) => c.image.attributionId === PLACEHOLDER_ATTRIBUTION).length;
  const rows = loadAttribution().filter((r) => used.has(r.attributionId));
  return (
    <main className="flex flex-col gap-4 px-4 pt-6 pb-6">
      <Link href="/" className="text-sm text-zinc-400 underline underline-offset-2">
        Home
      </Link>
      <h1 className="text-2xl font-semibold">Image credits and licenses</h1>
      <p className="text-zinc-400">
        Every image is public domain, openly licensed, or an original drawing. Classification for teaching by
        Fracture Classification Trainer; no endorsement implied.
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
            <p className="mt-1 text-zinc-200">{creditLine(r)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
