import Link from "next/link";
import { loadCases, loadPacks } from "@/lib/content";

// Minimal entry point for the case engine. The full home screen (streak, accuracy bars,
// pack progress, mode entries) is specs/case-flow.md §6, a later feature.
export default function Home() {
  const packs = loadPacks();
  const cases = loadCases();
  return (
    <main className="flex flex-1 flex-col gap-8 px-4 pt-10 pb-6">
      <header>
        <p className="text-sm font-medium uppercase tracking-widest text-amber-500">Fracture Trainer</p>
        <h1 className="mt-2 text-3xl font-semibold leading-tight">Read the film. Name the pattern. Make the call.</h1>
        <p className="mt-3 text-zinc-400">Five cases a day. Locate, classify, decide, then learn why.</p>
      </header>

      <Link
        href="/learn"
        className="flex min-h-14 items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
      >
        Start Today&apos;s Cases
      </Link>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Packs</h2>
        <ul className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {packs.map((p) => (
            <li key={p.id} className="flex items-center justify-between px-4 py-3">
              <span>
                {p.title} <span className="text-zinc-500">· {p.system}</span>
              </span>
              <span className="text-sm text-zinc-500">
                {(() => {
                  const n = cases.filter((c) => c.pack === p.id).length;
                  return `${n} case${n === 1 ? "" : "s"}`;
                })()}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
