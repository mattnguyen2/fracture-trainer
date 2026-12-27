import { Icon } from "@/components/Icon";

/** Closed list of sources at the end of a reveal. The whole 44px row opens it. */
export function Sources({ title = "Sources", sources, className = "" }: { title?: string; sources: { url: string; label: string }[]; className?: string }) {
  return (
    <details className={`group rounded-card border border-line px-4 ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm text-muted [&::-webkit-details-marker]:hidden">
        {title} ({sources.length})
        <Icon name="chevron-down" className="h-5 w-5 group-open:rotate-180" />
      </summary>
      <ul className="flex flex-col gap-2 pt-1 pb-3 text-sm">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky underline">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
