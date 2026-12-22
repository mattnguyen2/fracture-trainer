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
    <ul data-flip className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
      {rows.map((r, i) => (
        <li key={i} className="flex gap-3 px-4 py-2.5">
          <span
            data-mark
            className={`w-4 shrink-0 pt-0.5 text-center ${r.right === null ? "text-zinc-500" : r.right ? "text-emerald-400" : "text-rose-400"}`}
            aria-label={r.right === null ? "not asked" : r.right ? "right" : "wrong"}
          >
            {r.right === null ? "·" : r.right ? "✓" : "✗"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">{r.label}</span>
            <span className="block leading-snug text-zinc-200">{r.answer}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
