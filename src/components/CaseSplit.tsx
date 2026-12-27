/**
 * The case layout. On a phone one column in reading order: `before`, the film, then `children`. From 1024px the film stays
 * put at the left and everything else scrolls at the right. No film: one column at a readable width.
 * data-split: the reveal's entrance moves the cards inside, not the whole block (useReveal in motion.ts).
 */
export function CaseSplit({ before, film, children }: { before?: React.ReactNode; film?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      data-split
      className={`flex flex-col gap-4 ${
        film ? "lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8" : "lg:mx-auto lg:w-full lg:max-w-3xl"
      }`}
    >
      {before && <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">{before}</div>}
      {film && (
        // Pins and credits can make it taller than the window: then it scrolls on its own.
        <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100svh-3rem)] lg:self-start lg:overflow-y-auto">{film}</div>
      )}
      <div className={`flex flex-col gap-4 ${film ? `lg:col-start-2 ${before ? "lg:row-start-2" : "lg:row-span-2 lg:row-start-1"}` : ""}`}>{children}</div>
    </div>
  );
}
