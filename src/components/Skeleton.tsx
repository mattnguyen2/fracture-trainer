/** A placeholder block. The pulse is CSS because it shows before the app's scripts have loaded. */
export function Skeleton({ className }: { className: string }) {
  return <span aria-hidden className={`block rounded-control bg-surface motion-safe:animate-pulse ${className}`} />;
}

/** A screen that is still reading this device's progress. `blocks`: one size class per placeholder, shaped like the screen. */
export function PageSkeleton({ label, blocks, wide }: { label: string; blocks: string[]; wide?: boolean }) {
  return (
    <main data-wide={wide || undefined} className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6">
      <p role="status" className="sr-only">
        {label}
      </p>
      {blocks.map((b, i) => (
        <Skeleton key={i} className={b} />
      ))}
    </main>
  );
}
