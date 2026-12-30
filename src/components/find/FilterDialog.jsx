import { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Dialog from '../ui/Dialog';

/**
 * Every filter in one place. Each is an ordinary list, and picks apply as you
 * make them. Drawn into <body>, because Find's own layer would box it in.
 */
export default function FilterDialog({ open, onClose, filters, onPick, onClear, count }) {
  const titleId = useId();
  const id = useId();
  return createPortal(
    <Dialog open={open} onClose={onClose} labelledBy={titleId} overlayClassName="bg-navy-950/60"
      className="find-dialog card-pro flex w-full max-w-xl max-h-[min(88dvh,720px)] flex-col outline-none">
      <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3">
        <h2 id={titleId} className="m-0 font-heading text-xl text-ink">Filter</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon"><X className="h-5 w-5" /></button>
      </div>
      <div className="grid gap-4 overflow-y-auto overscroll-contain p-5 sm:grid-cols-2">
        {filters.map((f) => (
          <div key={f.key} className="min-w-0">
            <label htmlFor={`${id}${f.key}`} className="label">{f.label}</label>
            <select id={`${id}${f.key}`} className="input w-full cursor-pointer truncate" value={f.chosen} onChange={(e) => onPick(f.key, e.target.value)}>
              <option value="">{f.any}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label} ({o.n})</option>)}
              {/* Typed as "in Texas", say, which isn't one of the cities. */}
              {f.chosen && !f.options.some((o) => o.value === f.chosen) && <option value={f.chosen}>{f.chosenLabel}</option>}
            </select>
          </div>
        ))}
      </div>
      {count === 0 && <p className="m-0 px-5 pb-3 text-sm text-ink-muted" role="status">No Chaps match all of that.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-5 py-3">
        <button type="button" onClick={onClear} className="btn btn-ghost btn-sm">Clear all</button>
        <button type="button" onClick={onClose} className="btn btn-primary">{count === 0 ? 'Close' : `Show ${count.toLocaleString()} ${count === 1 ? 'Chap' : 'Chaps'}`}</button>
      </div>
    </Dialog>,
    document.body,
  );
}
