import Link from "next/link";
import { notFound } from "next/navigation";
import { AnatomyButton } from "@/components/AnatomyButton";
import { Icon } from "@/components/Icon";
import { studyHref } from "@/lib/browse";
import { loadAnatomy, loadCases, loadCredits, loadComparePairs, loadReferences } from "@/lib/content";
import { compareHref, humanizeKey, sourceNumbers, type ReferenceSystem } from "@/lib/reference";

/** Every system is prerendered: bookmarkable, shareable, and saved for offline use. */
export function generateStaticParams() {
  return loadReferences().map((r) => ({ system: r.slug }));
}

async function find(params: Promise<{ system: string }>): Promise<ReferenceSystem | null> {
  const { system } = await params;
  return loadReferences().find((r) => r.slug === system) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/browse/[system]">) {
  const r = await find(params);
  if (!r) return { title: "Reference not found" };
  return { title: r.title, description: r.overview.split(/(?<=\.)\s/)[0] };
}

const SECTIONS = [
  { id: "criteria", label: "Criteria" },
  { id: "tell-apart", label: "Tell apart" },
  { id: "pearls", label: "Pearls" },
  { id: "pitfalls", label: "Pitfalls" },
  { id: "examples", label: "Examples" },
  { id: "sources", label: "Sources" },
];

const H2 = "scroll-mt-4 text-sm font-medium uppercase tracking-wider text-muted";

/** Browse reference page (spec §5): overview, key facts, criteria, discriminators, pearls, pitfalls, examples, sources. */
export default async function ReferencePage({ params }: PageProps<"/browse/[system]">) {
  const r = await find(params);
  if (!r) notFound();
  const nums = sourceNumbers(r);
  const cases = loadCases();
  const examples = r.exampleCaseIds.map((id) => ({
    id,
    classification: r.exampleCases.find((e) => e.id === id)?.classification ?? id,
    position: cases.filter((c) => c.pack === r.pack).findIndex((c) => c.id === id) + 1,
  }));
  const pairs = loadComparePairs().filter((p) => p.caseIds.every((id) => cases.find((c) => c.id === id)?.pack === r.pack));
  const model = loadAnatomy().find((a) => a.packs.includes(r.pack))?.model;
  const [, ...cols] = r.criteriaTable.columns; // first column is the row name

  return (
    <main className="flex flex-col gap-7 px-4 pt-4 pb-6">
      <Link href="/browse" className="min-h-11 self-start py-3 text-sm text-muted underline underline-offset-2">
        All references and cases
      </Link>

      <header>
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Reference</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight">{r.title}</h1>
        <p className="mt-3 leading-relaxed text-ink">{r.overview}</p>
      </header>

      <nav aria-label="On this page" className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="flex min-h-11 shrink-0 items-center rounded-full border border-line bg-surface px-4 text-sm text-ink"
          >
            {s.label}
          </a>
        ))}
      </nav>

      {model && <AnatomyButton pack={r.pack} credits={{ [model.attributionId]: loadCredits()[model.attributionId] }} />}

      <section aria-labelledby="key-facts">
        <h2 id="key-facts" className={H2}>
          Key facts
        </h2>
        <dl className="mt-3 divide-y divide-line rounded-2xl border border-line">
          {Object.entries(r.keyFacts).map(([k, v]) => (
            <div key={k} className="px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{humanizeKey(k)}</dt>
              <dd className="mt-1 leading-snug text-ink">
                {Array.isArray(v) ? (
                  <ul className="list-disc space-y-1 pl-5">
                    {v.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="criteria">
        <h2 id="criteria" className={H2}>
          Criteria
        </h2>
        <p className="mt-1 text-xs text-muted">One card per class. Numbers cite the sources at the bottom.</p>
        <div className="mt-3 flex flex-col gap-3">
          {r.criteriaTable.rows.map((row) => (
            <article key={row.classification} className="rounded-2xl border border-line p-4">
              <h3 className="text-lg font-semibold text-primary">{row.classification}</h3>
              <dl className="mt-2 flex flex-col gap-2">
                {cols.map((c) => (
                  <div key={c.key}>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{c.label}</dt>
                    <dd className="mt-0.5 leading-snug text-ink">{row[c.key] as string}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted">
                Sources:{" "}
                {row.sourceLabels.map((l, i) => (
                  <span key={l}>
                    {i > 0 && " "}
                    <a href={`#source-${nums.get(l)}`} className="text-sky underline" aria-label={`Source ${nums.get(l)}: ${l}`}>
                      [{nums.get(l)}]
                    </a>
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>
      </section>

      <ListSection id="tell-apart" title="Tell them apart on the film" items={r.discriminators} />

      <section aria-labelledby="pearls" className="rounded-2xl border border-accent/60 bg-accent/10 p-4">
        <h2 id="pearls" className="scroll-mt-4 text-xs font-semibold uppercase tracking-wider text-accent">
          Pearls
        </h2>
        <ul className="mt-2 flex flex-col gap-2">
          {r.pearls.map((p) => (
            <li key={p} className="leading-snug">
              {p}
            </li>
          ))}
        </ul>
      </section>

      <ListSection id="pitfalls" title="Pitfalls" items={r.pitfalls} />
      {r.uncertainties.length > 0 && (
        <ListSection id="uncertainties" title="Where sources disagree" items={r.uncertainties} muted />
      )}

      <section aria-labelledby="examples">
        <h2 id="examples" className={H2}>
          Example cases
        </h2>
        <ul className="mt-3 flex flex-col gap-2">
          {examples.map((e) => (
            <li key={e.id}>
              <Link
                href={studyHref(e.id)}
                className="press flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-line px-4 py-2 active:bg-raised"
              >
                <span>
                  <span className="font-medium">{e.classification}</span>
                  <span className="block text-sm text-muted">Case {e.position}: film, answers, science card</span>
                </span>
                <Icon name="chevron-right" className="h-5 w-5 text-primary" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-col gap-2">
          <Link
            href={`/browse?pack=${r.pack}`}
            className="press flex min-h-12 items-center justify-center rounded-xl border border-line text-sm font-medium active:bg-raised"
          >
            All cases in this pack
          </Link>
          {pairs.map((p) => (
            <Link
              key={p.id}
              href={compareHref(p.id)}
              className="press flex min-h-12 items-center justify-center rounded-xl border border-line px-3 text-center text-sm font-medium active:bg-raised"
            >
              Compare: {p.title}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="sources">
        <h2 id="sources" className={H2}>
          Sources
        </h2>
        <ol className="mt-3 flex flex-col gap-2 text-sm">
          {r.sources.map((s, i) => (
            <li key={s.label} id={`source-${i + 1}`} className="scroll-mt-4 [overflow-wrap:anywhere]">
              <span className="text-muted">[{i + 1}]</span>{" "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sky underline">
                {s.label}
              </a>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

function ListSection({ id, title, items, muted = false }: { id: string; title: string; items: string[]; muted?: boolean }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={H2}>
        {title}
      </h2>
      <ul className={`mt-3 flex flex-col gap-2 ${muted ? "text-muted" : "text-ink"}`}>
        {items.map((x) => (
          <li key={x} className="flex gap-3 leading-snug">
            <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-line" />
            <span>{x}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
