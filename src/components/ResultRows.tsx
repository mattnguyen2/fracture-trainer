import { Icon } from "@/components/Icon";

/** One answered (or skipped) question on a reveal: mark, step label, the key. */
export interface ResultRow {
  label: string;
  /** The key answer text. */
  answer: string;
  /** true right, false wrong, null not asked. */
  right: boolean | null;
}

/**
 * Reveal answer list: a fixed mark column, then the step label stacked above the key, so long labels
 * such as "Decide (standard clinical)" never push the answers into a ragged column at 390px.
 */
export function ResultRows({ rows }: { rows: ResultRow[] }) {
  return (
    <ul data-flip className="divide-y divide-line rounded-2xl border border-line">
      {rows.map((r, i) => (
        <li key={i} className="flex gap-3 px-4 py-2.5">
          <span
            data-mark
            role="img"
            className={`w-4 shrink-0 pt-0.5 ${r.right === null ? "text-muted" : r.right ? "text-primary" : "text-danger"}`}
            aria-label={r.right === null ? "not asked" : r.right ? "right" : "wrong"}
          >
            <Icon name={r.right === null ? "minus" : r.right ? "check" : "x"} className="h-4 w-4 stroke-3" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-muted">{r.label}</span>
            <span className="block leading-snug text-ink">{r.answer}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
