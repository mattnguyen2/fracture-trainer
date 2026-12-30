/** A credit line (creditLine in lib/attribution.ts) with its web addresses made into links: source and license. */
export function Credit({ text }: { text: string }) {
  // One capture group puts the addresses at the odd indexes. A source address may itself end in ")", the license one never does.
  return text.split(/(https?:\/\/\S+?)(?=,?\s|\)?\.(?:\s|$)|$)/).map((t, i) =>
    i % 2 ? (
      <a key={i} href={t} target="_blank" rel="noopener noreferrer" className="text-sky underline">
        {t}
      </a>
    ) : (
      t
    ),
  );
}
