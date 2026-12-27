import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SharedTarget } from "@/components/Motion";
import { loadCases, loadComparePairs, loadPacks } from "@/lib/content";
import { compareHref } from "@/lib/reference";

export const metadata = { title: "Compare" };

/** Compare mode (spec §5): pairs of films, one question, a reveal that names the discriminating feature. */
export default function ComparePage() {
  const pairs = loadComparePairs();
  const cases = loadCases();
  const packs = loadPacks();
  const packOf = (caseId: string) => cases.find((c) => c.id === caseId)?.pack;
  return (
    <main data-wide className="flex flex-col gap-5 px-gutter pt-4 lg:pt-8 pb-6">
      <Link href="/" className="min-h-11 self-start py-3 text-sm text-muted underline underline-offset-2 lg:hidden">
        Home
      </Link>
      <div>
        <SharedTarget path="/compare" className="w-fit text-sm font-semibold text-muted">
          Compare
        </SharedTarget>
        <h1 className="mt-1 text-2xl font-semibold leading-tight">Two films, one question.</h1>
        <p className="mt-2 text-muted">
          Look at both, pick one, then see the feature that separates them. Practice only; nothing is recorded.
        </p>
      </div>
      {pairs.length > 0 && (
        <Link
          href={compareHref(pairs[0].id)}
          prefetch
          data-go
          className="press flex min-h-14 lg:self-start items-center justify-center rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press"
        >
          Start with pair 1
        </Link>
      )}
      <ol className="grid gap-2 lg:grid-cols-2 lg:gap-3">
        {pairs.map((p, i) => (
          <li key={p.id}>
            <Link
              href={compareHref(p.id)}
              className="press flex min-h-16 items-center justify-between gap-3 rounded-card border border-line px-4 py-3 active:bg-raised"
            >
              <span>
                <span className="text-sm text-muted">
                  {i + 1}. {packs.find((x) => x.id === packOf(p.caseIds[0]))?.title}
                </span>
                <span className="block leading-snug">{p.title}</span>
              </span>
              <Icon name="chevron-right" className="h-5 w-5 text-muted" />
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
