import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { spring } from '../../lib/motion';
import { FIND_START, PAGE, filtersFor, optionsFor, readSearch, search } from '../../utils/findSearch';
import { canMentionActivity, tagKey } from '../../utils/westlakeHighlights';
import { Contours } from '../hills/motifs';
import { Skeleton } from '../ui/Skeleton';
import ChapCard from './ChapCard';
import FilterDialog from './FilterDialog';
import './find.css';


// A few searches this member would plausibly make, from their own profile.
// Only ones that find somebody.
function ideasFor(me, filters) {
  const pick = (key, value) => {
    const o = value && filters.find((f) => f.key === key)?.options.find((x) => x.value === value);
    return o ? [{ key, ...o, label: key === 'gradYear' ? `Class of ${o.label}` : o.label }] : [];
  };
  if (!me) return [];
  return [
    ...pick('gradYear', String(me.gradYear || '')),
    ...(me.activities || []).filter(canMentionActivity).slice(0, 2).flatMap((a) => pick('activity', tagKey(a))),
    ...pick('place', me.metro || me.location),
  ].slice(0, 3);
}

/**
 * Find. Search first, in plain words; the filters are one button beside it.
 * `people` are matches with `common` (utils/introductions.js). The search
 * lives here so typing redraws only this page; it's handed back on the way out
 * (`onLeave`) and comes in again as `kept`.
 */
export default function FindView({ people, me, userId, loading, failed, onRetry, kept, onLeave, asksOnly, onOpen, onMessage, onAsk, onEditProfile, onTestReply }) {
  const [filtering, setFiltering] = useState(false);
  const [find, setFind] = useState(kept);
  const leaving = useRef();
  useEffect(() => { leaving.current = () => onLeave(find); });
  useEffect(() => () => leaving.current(), []);
  const box = useRef(null);
  const { q, picked, dropped, order, count } = find;
  const change = (next) => setFind((f) => ({ ...f, count: PAGE, ...(typeof next === 'function' ? next(f) : next) }));

  // Typing stays quick on a long list: results follow a moment behind.
  const query = useDeferredValue(q);
  const candidates = useMemo(() => people.map((m) => m.candidate), [people]);
  const filters = useMemo(() => filtersFor(candidates), [candidates]);
  const ideas = useMemo(() => ideasFor(me, filters), [me, filters]);

  const result = useMemo(() => search(candidates, { q: query, picked, dropped }), [candidates, query, picked, dropped]);
  const { typed } = result;
  const labelOf = (k, v) => {
    const label = filters.find((f) => f.key === k)?.options.find((o) => o.value === v)?.label || v;
    return k === 'gradYear' ? `Class of ${label}` : label;
  };
  const chips = [
    ...Object.entries(picked).filter(([, v]) => v).map(([key, v]) => ({ key, label: labelOf(key, v) })),
    ...Object.keys(typed).map((key) => ({ key, label: result.labels[key] })),
  ];

  const found = useMemo(() => {
    const kept = new Set(result.list);
    const year = (m) => m.candidate.gradYear || 0;
    const away = (m) => (me?.gradYear && year(m) ? Math.abs(me.gradYear - year(m)) : 99);
    // People with an account come first: they're the ones who can write back.
    const here = (m) => (m.candidate.isRegisteredUser === false ? 0 : 1);
    return people.filter((m) => kept.has(m.candidate)).sort(order === 'class'
      ? (a, b) => year(b) - year(a) || here(b) - here(a) || a.candidate.name.localeCompare(b.candidate.name)
      // Then the most in common, then the classes nearest yours.
      : (a, b) => here(b) - here(a) || b.common.score - a.common.score || away(a) - away(b) || a.candidate.name.localeCompare(b.candidate.name));
  }, [people, result, order, me]);

  // In the window, each list counts only people who fit everything else.
  const open = useMemo(() => (filtering ? filters.map((f) => ({
    ...f,
    options: optionsFor(f.key, search(candidates, { q: query, picked: { ...picked, [f.key]: '' }, dropped: { ...dropped, [f.key]: true } }).list),
    chosen: picked[f.key] || typed[f.key] || '',
    chosenLabel: picked[f.key] ? labelOf(f.key, picked[f.key]).replace('Class of ', '') : result.labels[f.key]?.replace('Class of ', ''),
  })) : []), [filtering, filters, candidates, query, picked, dropped, typed, result]); // eslint-disable-line react-hooks/exhaustive-deps

  // The latest word wins: a city you type replaces the one you picked.
  const type = (value) => change((f) => {
    const before = readSearch(f.q, candidates).filters;
    const now = readSearch(value, candidates).filters;
    const next = { ...f.picked };
    for (const k of Object.keys(now)) if (now[k] !== before[k]) delete next[k];
    return { q: value, picked: next, dropped: value.trim() ? f.dropped : {} };
  });
  const pick = (key, value) => change((f) => ({
    picked: { ...f.picked, [key]: value },
    // Taken off, it stays off until you type something else there.
    dropped: value || !typed[key] ? f.dropped : { ...f.dropped, [key]: typed[key] },
  }));
  const reset = () => change({ q: FIND_START.q, picked: FIND_START.picked, dropped: FIND_START.dropped });
  const drop = (key) => { pick(key, ''); box.current?.focus({ preventScroll: true }); };
  const clear = () => { reset(); box.current?.focus({ preventScroll: true }); };

  const shown = found.slice(0, count);
  const reachable = found.filter((m) => m.candidate.isRegisteredUser !== false).length;
  const groups = order === 'class'
    ? [...new Set(shown.map((m) => m.candidate.gradYear || 0))].map((y) => ({ key: y, title: y ? `Class of ${y}` : 'Class year not listed', items: shown.filter((m) => (m.candidate.gradYear || 0) === y) }))
    : [{ key: 'all', title: '', items: shown }];

  return (
    <div className="find tab-in">
      <Contours className="absolute -top-8 -right-4 -z-10 h-[170px] w-[70%] text-ink/[0.08]" align="xMaxYMid" />
      <h1 className="font-heading">Find a Chap</h1>

      {people.length > 1 && (
        <>
          <div className="find-bar" role="search">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="find-q" className="sr-only">Search by name, team, college, job or city</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" strokeWidth={1.75} />
              <input ref={box} id="find-q" type="search" enterKeyHint="search" autoComplete="off" value={q}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                placeholder="Try “nurses in Houston”" className="input h-12 w-full bg-surface pl-11" />
            </div>
            {filters.length > 0 && (
              <button type="button" className="find-filter" aria-haspopup="dialog" onClick={() => setFiltering(true)}>
                <SlidersHorizontal aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.75} /> Filter
              </button>
            )}
          </div>

          {chips.length > 0 ? (
            <div className="find-chips" role="group" aria-label="Looking for">
              {chips.map((c) => (
                <button key={c.key} type="button" className="find-chip is-on" onClick={() => drop(c.key)} aria-label={`Remove ${c.label}`}>
                  <span className="truncate">{c.label}</span><X aria-hidden="true" className="h-4 w-4 shrink-0" />
                </button>
              ))}
              <button type="button" className="find-clear" onClick={clear}>Clear all</button>
            </div>
          ) : !q && ideas.length > 0 && (
            <div className="find-chips" role="group" aria-label="Searches from your profile">
              {ideas.map((o) => (
                <button key={o.key + o.value} type="button" className="find-chip" onClick={() => pick(o.key, o.value)}>
                  <span className="truncate">{o.label}</span><span className="tabular text-ink-muted" aria-label={`, ${o.n} ${o.n === 1 ? 'Chap' : 'Chaps'}`}>{o.n}</span>
                </button>
              ))}
            </div>
          )}

          {result.missed && <p className="find-missed" role="status">Nobody here matches “{result.missed}”, so these match the rest of your search.</p>}

          <div className="find-count">
            <p role="status">{loading ? '' : `${found.length.toLocaleString()} ${found.length === 1 ? 'Chap' : 'Chaps'}${reachable < found.length ? `, ${reachable.toLocaleString()} on ChapConnect` : ''}`}</p>
            <label><span className="sr-only">Order</span>
              <select value={order} onChange={(e) => change({ order: e.target.value })}>
                <option value="shared">Most in common first</option>
                <option value="class">By class year</option>
              </select>
            </label>
          </div>
        </>
      )}

      {loading ? (
        <div className="find-grid" aria-busy="true" aria-label="Loading Chaps">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="card-pro find-card"><Skeleton className="h-11 w-2/3" /><Skeleton className="mt-4 h-4 w-4/5" /><Skeleton className="mt-2 h-4 w-3/5" /></div>)}
        </div>
      ) : failed && !people.length ? (
        <div className="find-none">
          <h2>We couldn’t load other Chaps.</h2>
          <p>Check your connection, then try again.</p>
          <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
        </div>
      ) : !people.length ? (
        <div className="find-none">
          <h2>You’re the first one here.</h2>
          <p>Chaps show up here as they join. Your profile is what they’ll find when they do.</p>
          <button type="button" className="btn btn-secondary" onClick={onEditProfile}>Look over your profile</button>
        </div>
      ) : !found.length ? (
        <div className="find-none">
          <h2>No Chaps match that.</h2>
          <p>{chips.length > 1 ? 'Take one of the filters off, or start over.' : 'Try a team, a city, a college or a job.'}</p>
          <button type="button" className="btn btn-secondary" onClick={clear}>See everyone</button>
        </div>
      ) : groups.map((g) => (
        <section key={g.key} aria-label={g.title || 'Chaps'}>
          {g.title && <h2 className="find-year font-heading">{g.title}</h2>}
          <ul className="find-grid">
            {/* Cards that stay glide to their new place. The rest come and go at
                once: fading them left gaps when someone typed quickly. */}
            {g.items.map((m) => (
              <motion.li key={m.candidate.id} layout="position" transition={{ layout: spring.soft }} className="chap-card card-pro find-card">
                <ChapCard person={m.candidate} common={m.common} headingLevel={g.title ? 3 : 2} userId={userId}
                  onOpen={() => onOpen(m)} onMessage={() => onMessage(m)} onAsk={asksOnly ? onAsk : undefined} onTestReply={onTestReply} />
              </motion.li>
            ))}
          </ul>
        </section>
      ))}

      {found.length > count && (
        <div className="mt-6 flex justify-center">
          <button type="button" className="btn btn-secondary" onClick={() => setFind((f) => ({ ...f, count: f.count + PAGE }))}>Show more</button>
        </div>
      )}

      <FilterDialog open={filtering} onClose={() => setFiltering(false)} filters={open} onPick={pick} onClear={reset} count={found.length} />
    </div>
  );
}
