/**
 * Loading placeholders. A block in the sunken tone with a soft highlight that
 * sweeps across it (`.skeleton` in index.css: a transform-only sweep, so it
 * stays on the compositor). Under reduced motion the sweep is skipped and the
 * block just sits there.
 *
 * Wrap a set of them in an element with aria-busy and a label; the blocks
 * themselves are hidden from screen readers.
 */
export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}

/** Placeholder in the shape of a Chap card: header band, name, school and work, note. */
export function ChapCardSkeleton() {
  return (
    <div className="blk cut flex flex-col overflow-hidden pb-5" aria-hidden="true">
      <Skeleton className="h-[46px] w-full rounded-none" />
      <div className="px-5 pt-4 space-y-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
      <div className="px-5 mt-5 grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-2.5 w-1/2" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
        ))}
      </div>
      <div className="px-5 mt-5 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
      </div>
    </div>
  );
}

/** Placeholder for a row in a list or table. */
export function RowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 p-4 sm:px-6" aria-hidden="true">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-8 w-24" />
    </div>
  );
}
