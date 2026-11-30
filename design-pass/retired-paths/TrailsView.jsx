import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mail, Users, X } from 'lucide-react';
import { duration, ease } from '../../lib/motion';
import GrowBar from '../motion/GrowBar';
import ART from '../../art/hillsArt';
import { INDUSTRIES } from '../../utils/smartSearch';
import ChapAvatar from '../ChapAvatar';
import { Tag, Sticker } from './index';
import { shortSchool, trailVerdict } from './trail';

/**
 * Trails: the directory read as a trail map. You build a path left to right
 * (class years, then college, then field) and the map follows: thick bundles
 * when you're looking at everyone, then one thread per Chap once the path
 * narrows to a single college and field. Stops nobody reached are shown but
 * can't be picked, so there's never an empty result. The likeliest next stop
 * gets a dashed gold ring, and the five Chaps closest to you are gold threads,
 * numbered to match the list.
 */

const MAP = ART.trailmap;
const crestY = (r, x) => {
  const a = MAP.crest[r];
  const i = Math.max(0, Math.min(a.length - 1.001, x / MAP.step));
  const lo = Math.floor(i);
  return a[lo] + (a[lo + 1] - a[lo]) * (i - lo) - 2;
};
const P = (x, r, dx = 0) => [x + dx, crestY(r, x)];

function crPath(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const TRAILHEAD = 450;
// Ranked slots: the most walked college and field sit in the middle of the map.
// Neighbouring slots sit on different ridges so their signs never collide.
const COLLEGE_SLOTS = [[460, 3], [280, 4], [640, 4], [110, 3], [800, 3]];
// Field peaks, left to right; fields are assigned to them in the order that
// keeps college-to-field trails from crossing (see fieldOrder below).
const FIELD_X = [110, 290, 460, 630, 800];
const ELSEWHERE = 'Elsewhere';
const OTHER_FIELDS = 'Other fields';
const YEAR_BUCKETS = [
  { key: 'pre2010', label: 'Before 2010', test: (y) => y && y < 2010 },
  { key: '2010', label: '2010 to 2014', test: (y) => y >= 2010 && y <= 2014 },
  { key: '2015', label: '2015 to 2019', test: (y) => y >= 2015 && y <= 2019 },
  { key: '2020', label: '2020 on', test: (y) => y >= 2020 },
];

const place = (k) => (k === ELSEWHERE ? ELSEWHERE : shortSchool(k, 20));
const fieldOf = (c) => INDUSTRIES[c.industry] || (c.industry ? String(c.industry) : '');
const PLAN_KEY = 'cc_trail_plan';

function readPlan() {
  try { return JSON.parse(localStorage.getItem(PLAN_KEY) || 'null'); } catch { return null; }
}

function topValues(list, get, n) {
  const counts = new Map();
  list.forEach((x) => { const v = get(x); if (v) counts.set(v, (counts.get(v) || 0) + 1); });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}

/**
 * A trail that draws itself from its start when it appears: picking a college
 * draws its red trail, then the trails on to each field. Dashed trails stay
 * plain, because pathLength would overwrite their dash pattern.
 */
// Markers at the end of a drawn thread: they pop up once the line reaches
// them. Plain under reduced motion.
function PopIn({ delay = 0, children }) {
  const reduce = useReducedMotion();
  if (reduce) return <g>{children}</g>;
  return (
    <motion.g initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease: ease.out, delay }}>
      {children}
    </motion.g>
  );
}

function DrawPath({ delay = 0, ...props }) {
  const reduce = useReducedMotion();
  if (reduce) return <path {...props} />;
  return (
    <motion.path
      {...props}
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: duration.slow, ease: ease.out, delay }}
    />
  );
}

/** One stop in the builder: name, count, a share bar and, for the likeliest next stop, why. */
const Opt = ({ k, n, total, on, ring, why, onClick, locked = false, onPeek, index = 0 }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseEnter={onPeek ? () => onPeek(k) : undefined}
    onMouseLeave={onPeek ? () => onPeek(null) : undefined}
    onFocus={onPeek ? () => onPeek(k) : undefined}
    onBlur={onPeek ? () => onPeek(null) : undefined}
    disabled={(n === 0 && !on) || locked}
    aria-pressed={on}
    className={`trail-opt ${ring ? 'ring' : ''}`}
  >
    <span className="truncate">{k}</span>
    <span className="ct">{n === 0 ? 'None yet' : n}</span>
    <span className="bar" aria-hidden="true"><GrowBar as="i" index={index} fraction={total ? Math.max(n ? 3 : 0, Math.round((100 * n) / total)) / 100 : 0} /></span>
    {why && <span className="why">{why}</span>}
  </button>
);

export default function TrailsView({ matches = [], onShowPeople, onMessage }) {
  const [years, setYears] = useState(null);
  const [college, setCollege] = useState(null);
  const [field, setField] = useState(null);
  const [threads, setThreads] = useState(true);
  const [plan, setPlan] = useState(readPlan);
  const [hover, setHover] = useState(null);

  // Stable stops: the four most common colleges and fields across everyone,
  // so the map's layout doesn't jump as you filter.
  const { colleges, fields, collegeOf, fieldKey } = useMemo(() => {
    const cands = matches.map((m) => m.candidate);
    const cols = topValues(cands, (c) => c.primarySchool, 4);
    const flds = topValues(cands, fieldOf, 4);
    const collegeOf = (c) => (cols.includes(c.primarySchool) ? c.primarySchool : c.primarySchool ? ELSEWHERE : null);
    const fieldKey = (c) => (flds.includes(fieldOf(c)) ? fieldOf(c) : fieldOf(c) ? OTHER_FIELDS : null);
    return { colleges: [...cols, ELSEWHERE], fields: [...flds, OTHER_FIELDS], collegeOf, fieldKey };
  }, [matches]);

  const bucket = YEAR_BUCKETS.find((b) => b.key === years);
  const pool1 = useMemo(() => matches.filter((m) => !bucket || bucket.test(m.candidate.gradYear)), [matches, bucket]);
  const pool2 = useMemo(() => pool1.filter((m) => !college || collegeOf(m.candidate) === college), [pool1, college, collegeOf]);
  const pool3 = useMemo(() => pool2.filter((m) => !field || fieldKey(m.candidate) === field), [pool2, field, fieldKey]);

  const countBy = (pool, get, key) => pool.filter((m) => get(m.candidate) === key).length;
  const collegeCounts = Object.fromEntries(colleges.map((k) => [k, countBy(pool1, collegeOf, k)]));
  const fieldCounts = Object.fromEntries(fields.map((k) => [k, countBy(pool2, fieldKey, k)]));
  const ringCollege = !college ? colleges.filter((k) => k !== ELSEWHERE).sort((a, b) => collegeCounts[b] - collegeCounts[a])[0] : null;
  const ringField = college && !field ? fields.filter((k) => k !== OTHER_FIELDS).sort((a, b) => fieldCounts[b] - fieldCounts[a])[0] : null;

  const pick = (setter, value, current, reset = []) => {
    setter(current === value ? null : value);
    reset.forEach((r) => r(null));
  };

  const closest = [...pool3].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5);
  const warmIds = new Map(closest.map((m, i) => [m.candidate.id || m.candidate.name, i + 1]));
  const stats = {
    walked: pool3.length,
    open: pool3.filter((m) => m.candidate.openTo?.length).length,
    connectors: pool3.filter((m) => m.candidate.prominentConnector).length,
    recent: pool3.reduce((mx, m) => Math.max(mx, m.candidate.gradYear || 0), 0),
    share: college && field && pool2.length ? Math.round((100 * pool3.length) / pool2.length) : null,
  };

  const savePlan = () => {
    const next = { college, field };
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(next)); } catch { /* private mode: plan stays for this visit */ }
    setPlan(next);
  };

  if (matches.length === 0) {
    return (
      <div className="blk cut p-8 text-center">
        <Sticker className="text-base">No paths yet</Sticker>
        <p className="mt-2 text-ink-muted">Paths show up once alumni add their college and job. Add yours in the You tab, then invite a classmate.</p>
      </div>
    );
  }

  // ---- map geometry ----
  const maxC = Math.max(1, ...Object.values(collegeCounts));
  const width = (n, max) => 1.6 + (n / max) * 12;
  const colPos = Object.fromEntries(colleges.map((k, i) => [k, COLLEGE_SLOTS[i]]));
  // Order the field peaks by the average position of the colleges that feed
  // them, weighted by Chaps, so the trails fan out instead of crossing.
  const fieldPos = (() => {
    const bary = fields.map((fk) => {
      let sum = 0, n = 0;
      colleges.forEach((ck) => {
        const k = pool1.filter((m) => collegeOf(m.candidate) === ck && fieldKey(m.candidate) === fk).length;
        sum += k * colPos[ck][0]; n += k;
      });
      return [fk, n ? sum / n : 460];
    }).sort((a, b) => a[1] - b[1]);
    return Object.fromEntries(bary.map(([fk], i) => [fk, FIELD_X[i]]));
  })();
  const focus = college || hover;
  const toCollege = (k, dx = 0) => {
    const [x, r] = colPos[k];
    return crPath([P(TRAILHEAD, 0, dx), P(TRAILHEAD + (x - TRAILHEAD) * 0.25, 1, dx), P(TRAILHEAD + (x - TRAILHEAD) * 0.6, 2, dx), P(x, r)]);
  };
  const toField = (ck, fk, dx = 0) => {
    const [x, r] = colPos[ck];
    const fx = fieldPos[fk];
    return crPath([P(x, r), P(x + (fx - x) * 0.35, 5, dx), P(x + (fx - x) * 0.75, 6, dx), P(fx, 7)]);
  };
  const links = [];
  if (focus) fields.forEach((fk) => {
    const n = pool1.filter((m) => collegeOf(m.candidate) === focus && fieldKey(m.candidate) === fk).length;
    if (n) links.push({ ck: focus, fk, n });
  });
  const maxL = Math.max(1, ...links.map((l) => l.n));
  const corridor = college && field && threads;

  // One thread per Chap from the college to the field, ending spread along the ridge by company.
  const threadGeo = corridor ? (() => {
    const [cx, cr] = colPos[college];
    const fx = fieldPos[field];
    const people = [...pool3].sort((a, b) => String(a.candidate.company || '').localeCompare(String(b.candidate.company || '')));
    const spread = Math.min(230, 30 + people.length * 11);
    const rand = rng(people.length * 31 + fx);
    return people.map((m, i) => {
      const ex = Math.max(20, Math.min(880, fx - spread / 2 + (people.length > 1 ? (spread * i) / (people.length - 1) : spread / 2)));
      const ey = crestY(6, ex) - 1;
      const s = P(cx, cr);
      const mid4 = [cx + (ex - cx) * 0.35 + (rand() - 0.5) * 40, crestY(4, cx + (ex - cx) * 0.35) + (rand() - 0.6) * 12];
      const mid5 = [cx + (ex - cx) * 0.7 + (rand() - 0.5) * 28, crestY(5, cx + (ex - cx) * 0.7) + (rand() - 0.6) * 12];
      return { m, d: crPath([[s[0] + (rand() - 0.5) * 6, s[1] - 6], mid4, mid5, [ex, ey]]), ex, ey, rank: warmIds.get(m.candidate.id || m.candidate.name) };
    });
  })() : [];

  const planOn = plan && plan.college && colPos[plan.college];
  const label = `Map of alumni paths. ${pool1.length} alumni start at Westlake. ` +
    colleges.map((k) => `${collegeCounts[k]} to ${k}`).join(', ') + '.' +
    (!college ? ' Hover over or pick a college to see the fields its grads work in.' : '') +
    (college ? ` From ${college}: ` + fields.map((k) => `${fieldCounts[k]} into ${k}`).join(', ') + '.' : '') +
    (corridor ? ` Zoomed to ${college} then ${field}: one thread per Chap, the five closest to you in gold.` : '');


  return (
    <div className="wall">
      <div className="grid gap-2 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        {/* ---- builder ---- */}
        <aside className="blk p-5 sm:p-6 flex flex-col gap-6" aria-label="Explore paths">
          <div>
            <h2 className="font-heading m-0 text-[30px] leading-tight text-ink">Explore paths</h2>
            <p className="m-0 mt-1.5 text-ink-muted">Pick a class year, a college, then a field to see who took that path.</p>
          </div>
          <div className="flex flex-col gap-6 pl-3">
            <section className={`trail-step ${years ? 'done' : ''}`} aria-labelledby="ts1">
              <h3 id="ts1"><span className="no">1</span>Westlake class</h3>
              <div className="flex flex-wrap gap-2">
                {YEAR_BUCKETS.map((b) => {
                  const n = matches.filter((m) => b.test(m.candidate.gradYear)).length;
                  return (
                    <button key={b.key} type="button" className="chip" aria-pressed={years === b.key} disabled={!n} onClick={() => pick(setYears, b.key, years)}>
                      {b.label} <span className="font-medium opacity-75 tabular">{n}</span>
                    </button>
                  );
                })}
              </div>
            </section>
            <section className={`trail-step ${college ? 'done' : ''}`} aria-labelledby="ts2">
              <h3 id="ts2"><span className="no">2</span>College <span className="of">of {pool1.length}</span></h3>
              <div className="flex flex-col gap-0.5">
                {colleges.map((k, i) => (
                  <Opt key={k} index={i} k={k} n={collegeCounts[k]} total={pool1.length} on={college === k} ring={ringCollege === k}
                    why={ringCollege === k ? 'Most popular' : null}
                    onClick={() => pick(setCollege, k, college, [setField])} onPeek={college ? undefined : setHover} />
                ))}
              </div>
            </section>
            <section className={`trail-step ${field ? 'done' : ''}`} aria-labelledby="ts3">
              <h3 id="ts3"><span className="no">3</span>Field they work in <span className="of">{college ? `of ${pool2.length} from ${place(college)}` : 'Pick a college first'}</span></h3>
              <div className="flex flex-col gap-0.5">
                {fields.map((k, i) => (
                  <Opt key={k} index={i} k={k} n={college ? fieldCounts[k] : pool1.filter((m) => fieldKey(m.candidate) === k).length} total={pool2.length} on={field === k} ring={ringField === k} locked={!college}
                    why={ringField === k ? `Most common after ${place(college)}` : null}
                    onClick={() => college && pick(setField, k, field)} />
                ))}
              </div>
            </section>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <h2 className="font-sans font-extrabold m-0 text-xl text-ink">Closest to you</h2>
              <span className="text-[13px] text-ink-muted">Gold on the map</span>
            </div>
            <p className="m-0 mb-1.5 text-sm text-ink-muted">Alumni on this path with the most in common with you.</p>
            <ol className="border-t-2 border-ink">
              {closest.map((m, i) => {
                const c = m.candidate;
                return (
                  <li key={c.id || i} className="grid grid-cols-[28px_40px_1fr_auto] items-start gap-x-2.5 py-2.5 border-b border-rule">
                    <span className="mt-2 w-6 h-6 rounded-full bg-eanes-gold border-2 border-[#102047] text-[#102047] grid place-items-center text-xs font-extrabold" aria-label={`Rank ${i + 1}`}>{i + 1}</span>
                    <ChapAvatar avatar={c.avatar} seed={c.id || c.name} size={40} className="border-2 border-ink" />
                    <span className="min-w-0">
                      <strong className="block text-[15px] leading-tight text-ink truncate">{c.name}{c.gradYear ? `, ${c.gradYear}` : ''}</strong>
                      <span className="block text-sm text-ink-muted truncate">{[c.company, c.primaryCareer].filter(Boolean).join(', ') || c.primarySchool}</span>
                      {trailVerdict(m.threads || []) && <span className="block text-[13px] leading-snug text-[#5C4300] dark:text-eanes-gold">{trailVerdict(m.threads || [])}</span>}
                    </span>
                    <button type="button" onClick={() => onMessage(m)} className="btn btn-ghost btn-icon" aria-label={`Message ${c.name}`}><Mail className="w-4 h-4" /></button>
                  </li>
                );
              })}
            </ol>
            <button type="button" className="btn btn-secondary w-full mt-3.5" onClick={() => onShowPeople({ college: college && college !== ELSEWHERE ? college : '', industry: field && field !== OTHER_FIELDS ? Object.keys(INDUSTRIES).find((k) => INDUSTRIES[k] === field) || '' : '' })}>
              <Users className="w-4 h-4" /> See all {pool3.length} on this path
            </button>
          </div>
        </aside>

        {/* ---- map ---- */}
        <section className="blk p-0 flex flex-col min-w-0 bg-[#F6E9CC] lg:sticky lg:top-[132px]" aria-label="Trail map">
          <div className="m-3 sm:m-4 bg-surface border-2 border-ink outline outline-1 outline-ink outline-offset-[3px] px-4 py-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Sticker tone="ink" className="text-[15px] mr-1">Your path</Sticker>
              {[bucket ? `Westlake, ${bucket.label}` : 'Westlake, all years', college, field].filter(Boolean).map((t, i, arr) => (
                <span key={i} className={`inline-flex items-center min-h-9 px-3 font-bold text-[15px] rounded-[3px] ${i === arr.length - 1 && arr.length > 1 ? 'bg-westlake-red text-white' : 'bg-[#102047] text-[#F4EEE1]'}`}>{t}</span>
              ))}
              <span className="flex-1" />
              {(years || college || field) && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setYears(null); setCollege(null); setField(null); }}><X className="w-4 h-4" />Clear</button>
              )}
              {college && <button type="button" className="btn btn-navy btn-sm" onClick={savePlan}>{plan && plan.college === college && plan.field === field ? 'Saved as your plan' : 'Save as my plan'}</button>}
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-2 border-t border-rule pt-3">
              {[
                [stats.walked, 'alumni on this path'],
                [stats.open, 'open to a chat'],
                [stats.connectors, 'connectors'],
                stats.share !== null ? [`${stats.share}%`, `of ${place(college)} grads work in this field`] : null,
                stats.recent ? [stats.recent, 'most recent class'] : null,
              ].filter(Boolean).map(([v, l]) => (
                <div key={l} className="flex flex-col"><b className="font-heading text-[26px] leading-none tabular text-ink">{v}</b><span className="text-[13px] text-ink-muted">{l}</span></div>
              ))}
            </div>
          </div>

          <div className="relative">
            <svg viewBox="0 190 900 810" className="poster block w-full h-auto" preserveAspectRatio="xMidYMax meet" role="img" aria-label={label}>
              <g dangerouslySetInnerHTML={{ __html: MAP.markup }} />
              {/* trailhead to colleges: width and the number on each trail are Chaps */}
              {colleges.map((ck, i) => {
                const n = collegeCounts[ck];
                if (!n) return null;
                const on = college === ck;
                const dim = focus && focus !== ck;
                const d = toCollege(ck, (i - 2) * 2.5);
                const w = width(n, maxC);
                const [x] = colPos[ck];
                const bx = TRAILHEAD + (x - TRAILHEAD) * 0.62;
                const by = crestY(2, bx) - 2;
                return (
                  <g key={ck} opacity={dim ? 0.3 : 1} onMouseEnter={college ? undefined : () => setHover(ck)} onMouseLeave={college ? undefined : () => setHover(null)}>
                    {on ? (
                      <><DrawPath d={d} fill="none" stroke="#F4EEE1" strokeWidth={w + 6} strokeLinecap="round" /><DrawPath d={d} fill="none" stroke="#C8102E" strokeWidth={w} strokeLinecap="round" /></>
                    ) : (
                      <><path d={d} fill="none" stroke="#102047" strokeWidth={w + 3} strokeLinecap="round" opacity=".7" /><path d={d} fill="none" stroke="#F4EEE1" strokeWidth={w} strokeLinecap="round" /></>
                    )}
                    {!college && (
                      <g>
                        <circle cx={bx} cy={by} r="12" fill={on ? '#C8102E' : '#FFFDF8'} stroke="#102047" strokeWidth="2" />
                        <text x={bx} y={by + 5} textAnchor="middle" fontFamily="'Barlow Semi Condensed', sans-serif" fontSize="15" fontWeight="700" fill="#102047">{n}</text>
                      </g>
                    )}
                  </g>
                );
              })}
              {/* colleges to fields: only for the college you picked or are pointing at */}
              {links.map(({ ck, fk, n }) => {
                const exact = college === ck && field === fk;
                if (exact && corridor) return null;
                const faded = field && !exact;
                const d = toField(ck, fk);
                const w = width(n, maxL) * 0.85;
                const fx = fieldPos[fk];
                const [cx] = colPos[ck];
                const bx = cx + (fx - cx) * 0.55;
                const by = crestY(5, bx) - 4;
                return (
                  <g key={ck + fk} opacity={faded ? 0.3 : 1}>
                    {exact || college === ck ? (
                      <><DrawPath delay={0.2} d={d} fill="none" stroke="#F4EEE1" strokeWidth={w + 5} strokeLinecap="round" /><DrawPath delay={0.2} d={d} fill="none" stroke={exact ? '#C8102E' : '#102047'} strokeWidth={w} strokeLinecap="round" /></>
                    ) : (
                      <><path d={d} fill="none" stroke="#102047" strokeWidth={w + 3} strokeLinecap="round" opacity=".7" /><path d={d} fill="none" stroke="#F4EEE1" strokeWidth={w} strokeLinecap="round" strokeDasharray="7 5" /></>
                    )}
                    <circle cx={bx} cy={by} r="12" fill="#FFFDF8" stroke="#102047" strokeWidth="2" />
                    <text x={bx} y={by + 5} textAnchor="middle" fontFamily="'Barlow Semi Condensed', sans-serif" fontSize="15" fontWeight="700" fill="#102047">{n}</text>
                  </g>
                );
              })}
              {/* your saved plan, dotted gold */}
              {planOn && (
                <g fill="none" stroke="#F0A81E" strokeWidth="3" strokeDasharray="1 6" strokeLinecap="round">
                  <path d={toCollege(plan.college, -10)} />
                  {plan.field && fieldPos[plan.field] && <path d={toField(plan.college, plan.field, -8)} />}
                </g>
              )}
              {/* corridor: one thread per Chap */}
              {corridor && (
                <g>
                  {/* Each Chap's thread draws in from the college, one after
                      another, then the closest five follow in gold. */}
                  {threadGeo.filter((t) => !t.rank).map((t, i) => (
                    <g key={t.m.candidate.id || t.m.candidate.name || i}>
                      <DrawPath delay={Math.min(i, 24) * 0.025} d={t.d} fill="none" stroke="#102047" strokeWidth="2.4" opacity=".55" />
                      <DrawPath delay={Math.min(i, 24) * 0.025} d={t.d} fill="none" stroke="#F4EEE1" strokeWidth="1" />
                      <PopIn delay={Math.min(i, 24) * 0.025 + 0.45}><circle cx={t.ex} cy={t.ey} r="2.4" fill="#C8102E" stroke="#F4EEE1" strokeWidth="1" /></PopIn>
                    </g>
                  ))}
                  {threadGeo.filter((t) => t.rank).map((t) => (
                    <g key={`w${t.rank}`}>
                      <title>{`${t.rank}. ${t.m.candidate.name}`}</title>
                      <DrawPath delay={0.35 + t.rank * 0.08} d={t.d} fill="none" stroke="#102047" strokeWidth="5" strokeLinecap="round" />
                      <DrawPath delay={0.35 + t.rank * 0.08} d={t.d} fill="none" stroke="#F0A81E" strokeWidth="2.6" strokeLinecap="round" />
                      <PopIn delay={0.8 + t.rank * 0.08}>
                        <circle cx={t.ex} cy={t.ey} r="9.5" fill="#F0A81E" stroke="#102047" strokeWidth="2" />
                        <text x={t.ex} y={t.ey + 4.4} textAnchor="middle" fontFamily="'Barlow Semi Condensed', sans-serif" fontSize="14" fontWeight="700" fill="#102047">{t.rank}</text>
                      </PopIn>
                    </g>
                  ))}
                </g>
              )}
              {/* career peaks */}
              {fields.map((fk) => {
                const x = fieldPos[fk];
                const y = crestY(7, x) + 2;
                const n = pool1.filter((m) => fieldKey(m.candidate) === fk).length;
                const on = field === fk;
                const n2 = focus ? pool1.filter((m) => collegeOf(m.candidate) === focus && fieldKey(m.candidate) === fk).length : n;
                const dim = focus && n2 === 0;
                return (
                  <g key={fk} opacity={dim ? 0.45 : 1}>
                    <path d={`M${x} ${y - 4}V${y - 22}`} stroke="#102047" strokeWidth="1.5" />
                    {/* Picking a field runs its flag up the pole in red. */}
                    <motion.path
                      key={on ? 'raised' : 'flag'}
                      d={`M${x} ${y - 22}l10 4l-10 4Z`}
                      fill={on ? '#C8102E' : '#102047'}
                      initial={on ? { y: 13, scaleY: 0.5 } : false}
                      animate={{ y: 0, scaleY: 1 }}
                      transition={{ duration: 0.45, ease: ease.out }}
                    />
                    {ringField === fk && <circle cx={x + 3} cy={y - 14} r="19" fill="none" stroke="#F0A81E" strokeWidth="3" strokeDasharray="5 4" />}
                    <Tag x={x < 150 ? x - 30 : x > 760 ? x + 30 : x} y={y - 86} anchor={x < 150 ? 'start' : x > 760 ? 'end' : 'middle'} size={18} tone={on ? 'navy' : 'paper'} text={fk} sub={(focus ? n2 : n) === 0 ? 'None yet' : focus ? `${n2} from ${place(focus)}` : `${n} Chaps in all`} />
                  </g>
                );
              })}
              {/* colleges */}
              {colleges.map((ck) => {
                const [x, r] = colPos[ck];
                const y = crestY(r, x);
                const n = collegeCounts[ck];
                const on = college === ck;
                const dim = (focus && focus !== ck) || n === 0;
                return (
                  <g key={ck} opacity={dim ? 0.55 : 1}>
                    {ringCollege === ck && <circle cx={x} cy={y - 14} r="20" fill="none" stroke="#F0A81E" strokeWidth="3" strokeDasharray="5 4" />}
                    <rect x={x - (on ? 7.5 : 6.5)} y={y - (on ? 27 : 24)} width={on ? 15 : 13} height={on ? 23 : 20} rx="2" fill={n ? '#C8102E' : '#F4EEE1'} stroke={n ? '#F4EEE1' : '#C8102E'} strokeWidth="2" />
                    <Tag x={x < 150 ? x - 24 : x > 760 ? x + 24 : x} y={y - 72} anchor={x < 150 ? 'start' : x > 760 ? 'end' : 'middle'} size={17} tone={on ? 'navy' : 'paper'} text={place(ck)} sub={n === 0 ? 'None yet' : `${n} ${n === 1 ? 'Chap' : 'Chaps'}`} />
                  </g>
                );
              })}
              {/* trailhead */}
              <g>
                <rect x={TRAILHEAD - 8} y={crestY(0, TRAILHEAD) - 30} width="16" height="32" fill="#E6DAC0" stroke="#102047" strokeWidth="1.5" />
                <path d={`M${TRAILHEAD - 8} ${crestY(0, TRAILHEAD) - 20}h16M${TRAILHEAD - 8} ${crestY(0, TRAILHEAD) - 10}h16`} stroke="#BFA97C" strokeWidth="1.2" />
                <Tag x={TRAILHEAD + 22} y={crestY(0, TRAILHEAD) - 56} size={18} tone="navy" text="Westlake High School" sub={`${pool1.length} Chaps start here${bucket ? `, ${bucket.label}` : ''}`} />
              </g>
            </svg>
            <div className="absolute right-3 bottom-3 flex flex-col items-end gap-2">
              {college && field && (
                <div className="flex bg-surface border-2 border-ink shadow-[2px_2px_0_#102047]" role="group" aria-label="Map detail">
                  <button type="button" aria-pressed={!threads} onClick={() => setThreads(false)} className={`min-h-10 px-3 text-sm font-bold ${!threads ? 'bg-[#102047] text-[#F4EEE1]' : 'text-ink'}`}>Overview</button>
                  <button type="button" aria-pressed={threads} onClick={() => setThreads(true)} className={`min-h-10 px-3 text-sm font-bold ${threads ? 'bg-[#102047] text-[#F4EEE1]' : 'text-ink'}`}>One Chap per thread</button>
                </div>
              )}
            </div>
          </div>
          {!college && <p className="m-0 px-4 py-2.5 text-sm text-ink border-t-2 border-ink bg-[#FFF6DD]">Hover over a college to see which fields its grads work in. Click it to choose it.</p>}
          <ul className="m-0 px-4 py-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink border-t-2 border-ink bg-surface" aria-label="Map key">
            <li className="flex items-center gap-2"><svg width="26" height="10" aria-hidden="true"><path d="M2 5H24" stroke="#C8102E" strokeWidth="6" strokeLinecap="round" /></svg>Your path</li>
            <li className="flex items-center gap-2"><svg width="26" height="10" aria-hidden="true"><path d="M2 5H24" stroke="#102047" strokeWidth="5" strokeLinecap="round" /><path d="M2 5H24" stroke="#F4EEE1" strokeWidth="2.5" strokeLinecap="round" /></svg>Number of alumni (wider line means more)</li>
            <li className="flex items-center gap-2"><svg width="26" height="12" aria-hidden="true"><path d="M2 6H24" stroke="#102047" strokeWidth="5" strokeLinecap="round" /><path d="M2 6H24" stroke="#F0A81E" strokeWidth="2.6" strokeLinecap="round" /></svg>Closest to you</li>
            <li className="flex items-center gap-2"><svg width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="#B88300" strokeWidth="2.5" strokeDasharray="4 3" /></svg>Most common next step</li>
            <li className="flex items-center gap-2"><svg width="26" height="10" aria-hidden="true"><path d="M2 5H24" stroke="#B88300" strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round" /></svg>Your plan</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
