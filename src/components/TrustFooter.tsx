import Link from "next/link";
import { ReportLink } from "@/components/ReportLink";
import { Sources } from "@/components/Sources";

/** Last thing on a reveal: what it was built from, what it is for, and the sources themselves. */
export function TrustFooter({ caseId, sources, hasFilm }: { caseId: string; sources: { url: string; label: string }[]; hasFilm: boolean }) {
  return (
    <section aria-label="Where this comes from" className="rounded-card bg-surface p-4">
      <h3 className="text-sm font-semibold text-muted">Where this comes from</h3>
      <p className="mt-1 text-sm leading-snug text-ink">
        {sources.length} cited source{sources.length === 1 ? "" : "s"}.{hasFilm && " Openly licensed film, credited to its author."} For learning, not for clinical use.
      </p>
      <Sources sources={sources} className="mt-3" />
      <Link href="/attribution" className="mt-1 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-2">
        All image and model credits
      </Link>
      <ReportLink caseId={caseId} />
    </section>
  );
}
