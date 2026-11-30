import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { popover } from '../../lib/motion';

/**
 * One Find filter as a compact button that opens a menu. The menu suits its
 * category:
 * - `list` (default): options with counts, most common first, and a search
 *   box once there are more than eight (colleges, companies, cities, majors).
 * - `years`: class years in a grid, grouped by decade, newest first.
 * Picking an option applies it and closes the menu; picking it again clears it.
 *
 * options: [[value, count], ...]
 */
export default function FilterMenu({ label, options, value, onChange, show = (v) => v, kind = 'list', noun }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [shift, setShift] = useState(0);
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const menuId = useId();
  const searchable = kind === 'list' && options.length > 8;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  // Slide the menu left as far as it needs to stay 16px inside the screen.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const width = Math.min(320, vw - 32);
    setShift(Math.min(0, vw - 16 - width - r.left));
    if (searchable) searchRef.current?.focus();
  }, [open, searchable]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? options.filter(([v]) => String(show(v)).toLowerCase().includes(needle)) : options;
  }, [options, q, show]);

  const pick = (v) => {
    onChange(v === value ? '' : v);
    setOpen(false);
    setQ('');
    triggerRef.current?.focus();
  };

  const decades = useMemo(() => {
    if (kind !== 'years') return [];
    const byDecade = new Map();
    for (const [v, n] of [...options].sort((a, b) => Number(b[0]) - Number(a[0]))) {
      const d = `${String(v).slice(0, 3)}0s`;
      if (!byDecade.has(d)) byDecade.set(d, []);
      byDecade.get(d).push([v, n]);
    }
    return [...byDecade.entries()];
  }, [kind, options]);

  const on = !!value;

  return (
    <div ref={wrapRef} className="relative">
      <div className={`filter-trigger ${on ? 'is-on' : ''}`}>
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((o) => !o)}
          className="flex h-full min-w-0 items-center gap-1.5 pl-3.5 pr-2.5 cursor-pointer"
        >
          {on ? (
            <span className="truncate max-w-[13rem]"><span className="sr-only">{label}: </span>{show(value)}</span>
          ) : (
            <span>{label}</span>
          )}
          {!on && <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
        </button>
        {on && (
          <button type="button" onClick={() => onChange('')} aria-label={`Clear ${label.toLowerCase()} filter`}
            className="flex h-full w-9 items-center justify-center border-l border-current/25 cursor-pointer">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="menu"
            id={menuId}
            role="dialog"
            aria-label={`Filter by ${label.toLowerCase()}`}
            variants={popover}
            initial="hidden"
            animate="show"
            exit="exit"
            style={{ left: shift, transformOrigin: 'top left' }}
            className="filter-menu"
          >
            {searchable && (
              <div className="relative border-b border-rule p-2">
                <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Search ${noun || label.toLowerCase()}`}
                  aria-label={`Search ${noun || label.toLowerCase()}`}
                  className="input h-10 pl-9 text-sm"
                />
              </div>
            )}

            {kind === 'years' ? (
              <div className="max-h-80 overflow-y-auto p-3 space-y-3">
                {decades.map(([decade, years]) => (
                  <div key={decade}>
                    <p className="mb-1.5 text-xs font-medium text-ink-faint">{decade}</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {years.map(([v, n]) => (
                        <button key={v} type="button" onClick={() => pick(v)} aria-pressed={v === value}
                          className="filter-year" title={`${n} ${n === 1 ? 'Chap' : 'Chaps'}`}>
                          <span className="tabular font-semibold">{v}</span>
                          <span className="tabular text-[11px] opacity-70">{n}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto py-1" aria-label={label}>
                {shown.length === 0 && <li className="px-4 py-3 text-sm text-ink-faint">No match for “{q}”</li>}
                {shown.map(([v, n]) => {
                  const sel = v === value;
                  return (
                    <li key={v}>
                      <button type="button" onClick={() => pick(v)} aria-pressed={sel}
                        className={`filter-option ${sel ? 'is-on' : ''}`}>
                        <Check className={`h-4 w-4 shrink-0 ${sel ? '' : 'invisible'}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate text-left">{show(v)}</span>
                        <span className="tabular text-xs text-ink-faint">{n}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
