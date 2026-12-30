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
