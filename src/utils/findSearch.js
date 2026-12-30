import { METRO_NAMES, METRO_STATES, metroFor } from './alumniMatchingEngine.js';
import { STATES, placeOf } from './affinityGroups.js';
import { canonicalSchool } from './affinityTaxonomy.js';
import { INDUSTRIES } from './smartSearch.js';
import { openToLabels } from './openTo.js';
import { isBlank, tagKey } from './westlakeHighlights.js';

// Find's search and filters. A filter means the same thing whether you typed
// it ("nurses in Houston") or picked it from the list: a college is any they
// attended, a company is any they've worked for, and a city takes in the towns
// around it. It all runs in the browser, on what's already in the list.

export const PAGE = 30;
// A search as the Dashboard keeps it: what's typed, what's picked, and which
// typed filters were taken off again (key to value).
export const FIND_START = { q: '', picked: {}, dropped: {}, order: 'shared', count: PAGE };

// Everything is compared in one plain form: "José O’Brien" and "jose obrien",
// "Track & Field" and "track and field", "Washington, D.C." and "washington dc".
const norm = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’‘ʼ.]/g, '').replace(/&/g, ' and ').replace(/theater/g, 'theatre')
  .replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();
const title = (s) => s.replace(/(^|\s)(?!of\b)\S/g, (x) => x.toUpperCase());
// "nurses" and "nurse", "coaches" and "coach".
const stem = (w) => (w.length < 4 || /(ss|us|is)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss)es$/, '$1').replace(/s$/, ''));

const STATE_CODE = Object.fromEntries(Object.entries(STATES).map(([code, name]) => [name, code]));
/** "San Antonio, TX", "san antonio, Texas" and "San Antonio TX" are one place. */
function cityOf(location) {
  const city = norm(String(location || '').split(',')[0]);
  const { state } = placeOf(location);
  if (state || String(location).includes(',')) return { city, state: state || norm(String(location).split(',').pop()) };
  const words = city.split(' ');
  for (const n of [2, 1]) {
    const last = words.slice(-n).join(' ');
    const code = STATE_CODE[last] || (STATES[last.toUpperCase()] && last.toUpperCase());
    if (code && words.length > n) return { city: words.slice(0, -n).join(' '), state: code };
  }
  // Just "Austin": the area is known, so the state is too.
  const metro = metroFor(location);
  return { city, state: STATE_CODE[city] || (metro ? METRO_STATES[metro][0] : '') };
}

/* ----------------------------------------------------------------- Filters */

const schoolKey = (s) => canonicalSchool(s) || norm(s);
// What a person has under each filter, as [value, label] pairs.
const VALUES = {
  place: (c) => {
    if (c.metro) return [[c.metro, c.metro]];
    const { city, state } = cityOf(c.location);
    return isBlank(city) ? [] : [[`${city}|${state}`, String(c.location).trim()]];
  },
  gradYear: (c) => (c.gradYear ? [[String(c.gradYear), String(c.gradYear)]] : []),
  activity: (c) => (c.activities || []).filter((s) => !isBlank(s)).map((s) => [tagKey(s), s]),
  college: (c) => (c.schools || []).filter((s) => !isBlank(s)).map((s) => [schoolKey(s), s]),
  industry: (c) => (c.industry ? [[c.industry, INDUSTRIES[c.industry] || c.industry]] : []),
  company: (c) => [c.company, ...(c.pastCompanies || [])].filter((s) => !isBlank(s)).map((s) => [norm(s), s]),
  major: (c) => (c.majors || []).filter((s) => !isBlank(s)).map((s) => [norm(s), s]),
};
export const FILTERS = [
  { key: 'place', label: 'City', any: 'Any city' },
  { key: 'gradYear', label: 'Class', any: 'Any class' },
  { key: 'activity', label: 'At Westlake', any: 'Any team, club or art' },
  { key: 'college', label: 'College', any: 'Any college' },
  { key: 'industry', label: 'Field', any: 'Any field' },
  { key: 'company', label: 'Company', any: 'Any company' },
  { key: 'major', label: 'Major', any: 'Any major' },
];

/** The choices for one filter, each with how many of these people it would leave. */
export function optionsFor(key, people) {
  const found = new Map();
  for (const c of people) {
    for (const [v, label] of new Map(VALUES[key](c))) {
      const e = found.get(v) || { n: 0, labels: new Map() };
      e.n += 1;
      e.labels.set(label, (e.labels.get(label) || 0) + 1); // shown the way most people typed it
      found.set(v, e);
    }
  }
  const options = [...found].map(([value, e]) => ({ value, n: e.n, label: [...e.labels].sort((a, b) => b[1] - a[1])[0][0] }));
  return options.sort(key === 'gradYear' ? (a, b) => b.value - a.value : (a, b) => a.label.localeCompare(b.label));
}

/** The filters worth offering: one choice that everybody has can't narrow anything. */
export const filtersFor = (people) => FILTERS.map((f) => ({ ...f, options: optionsFor(f.key, people) }))
  .filter((f) => f.options.some((o) => o.n < people.length));

function inPlace(c, value) {
  if (c.metro === value) return true;
  const mine = cityOf(c.location);
  if (value.startsWith('state:')) return mine.state === value.slice(6);
  const [city, state] = value.split('|');
  // With no state given on either side, the same town name is enough.
  return state !== undefined && mine.city === city && (!state || !mine.state || mine.state === state);
}
const passes = (c, filters) => Object.entries(filters).every(([key, value]) => !value
  || (key === 'place' ? inPlace(c, value) : VALUES[key](c).some(([v]) => v === value)));

/* ------------------------------------------------------- Reading the search */

const STOP = new Set(('a an the who whos that went go goes to at in of and with work works worked working is are was were did do does from for on near around '
  + 'people person alumni alum alums chaps chap grads grad living live lives lived based studied study studying class classmates year attended attend me i my find show any someone anyone everyone '
  + 'somebody anybody everybody played play plays player players team westlake now currently job jobs know knows about need want looking like help graduated graduate graduates graduating '
  + 'majored majoring major degree as has have had been used use college university school high career company other some all there here by be').split(' '));
const words = (list) => Object.fromEntries(Object.entries(list).flatMap(([field, s]) => s.split(',').map((w) => [w, field])));
// Words for a whole field. Anything narrower ("nurse") is looked for in job
// titles first, so it doesn't bring back every doctor.
const BROAD = words({
  software: 'software,tech,technology,coding,programming,information technology', finance: 'finance,banking', consulting: 'consulting',
  healthcare: 'healthcare,health care,medicine,medical', law: 'law,legal', education: 'education,teaching', marketing: 'marketing,advertising',
  engineering: 'engineering', real_estate: 'real estate',
});
// Used only when nobody here has the word in their title.
const NARROW = words({
  software: 'developer,programmer,coder', finance: 'banker,accountant,investor', consulting: 'consultant', healthcare: 'doctor,physician,nurse,surgeon',
  law: 'lawyer,attorney', education: 'teacher,professor', marketing: 'marketer', real_estate: 'realtor,broker',
});
const SHORT_SCHOOLS = ['ut austin', 'ut', 'university of texas', 'tamu', 'a&m', 'texas a&m', 'mit', 'cmu', 'smu', 'tcu', 'ucla', 'uc berkeley', 'usc', 'nyu', 'unc', 'uva', 'jhu', 'washu', 'upenn', 'penn', 'georgia tech', 'umich', 'uga', 'uiuc'];
const METRO_WORDS = { 'bay area': 'San Francisco', 'san francisco bay area': 'San Francisco', sf: 'San Francisco', 'san fran': 'San Francisco', nyc: 'New York', la: 'Los Angeles', dc: 'Washington, DC', 'washington dc': 'Washington, DC', dfw: 'Dallas' };
// Towns that are also ordinary words need an "in" in front.
const NEEDS_IN = new Set(['mobile', 'reading', 'orange', 'normal', 'eagle', 'liberty', 'independence', 'enterprise', 'commerce', 'hope', 'paradise', 'westlake', 'remote']);
const IN = /^(in|near|around|from|to)$/;

// The words worth looking for, worked out once per list.
const vocabularies = new WeakMap();
function vocabulary(people) {
  if (vocabularies.has(people)) return vocabularies.get(people);
  const v = { place: new Map(), college: new Map(), company: new Map(), activity: new Map(), roles: new Set(), roleWords: new Set() };
  const add = (map, phrase, value, label) => { if (phrase.length > 1 && !map.has(phrase)) map.set(phrase, { value, label }); };

  // A name everyone knows means the whole area; other towns mean just that town.
  for (const m of METRO_NAMES) if (!/^Washington/.test(m)) for (const p of new Set([norm(m), norm(m).split(' fort ')[0], norm(m).replace(/ (city|bay area)$/, '')])) add(v.place, p, m, m);
  for (const [w, city] of Object.entries(METRO_WORDS)) add(v.place, w, metroFor(city), metroFor(city));
  const schools = new Map();
  for (const c of people) {
    const { city } = cityOf(c.location);
    if (city && !isBlank(city) && city !== 'washington') add(v.place, city, `${city}|`, title(city));
    for (const [k, label] of VALUES.college(c)) { schools.set(k, label); add(v.college, norm(label), k, label); }
    for (const [k, label] of VALUES.company(c)) add(v.company, k, k, label);
    for (const [k, label] of VALUES.activity(c)) { add(v.activity, norm(label), k, label); add(v.activity, norm(k), k, label); }
    for (const role of [c.primaryCareer, ...(c.jobs || []).map((j) => j.role)]) { const r = norm(role); v.roles.add(r); r.split(' ').forEach((w) => v.roleWords.add(w)); }
  }
  for (const [name, code] of Object.entries(STATE_CODE)) add(v.place, name, `state:${code}`, name === 'washington' ? 'Washington State' : title(name));
  for (const s of SHORT_SCHOOLS) { const k = schoolKey(s); if (schools.has(k)) add(v.college, norm(s), k, schools.get(k)); }
  // "Arkansas" for the University of Arkansas, but only where it can't be the place.
  for (const [k, label] of schools) {
    const core = norm(label).replace(/\b(university of|the|college|university|institute of technology)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (core.length > 3 && !BROAD[core] && !STOP.has(core)) add(v.college, core, k, label);
  }
  vocabularies.set(people, v);
  return v;
}

/** The longest phrase in the query that the list knows, as { i, n, value, label }. */
function longest(map, tokens, ok = () => true) {
  for (let n = Math.min(9, tokens.length); n > 0; n--) {
    for (let i = 0; i + n <= tokens.length; i++) {
      const part = tokens.slice(i, i + n);
      if (part.some((t) => t.used)) continue;
      const phrase = part.map((t) => t.w).join(' ');
      const hit = map.get(phrase);
      if (hit && ok(phrase, tokens.slice(Math.max(0, i - 2), i).map((t) => t.w).join(' '))) return { i, n, phrase, ...hit };
    }
  }
  return null;
}

/**
 * Turns "software in SF" or "soccer class of 2015" into filters. `rest` is what
 * it couldn't place, which is looked for in names and profiles instead.
 */
export function readSearch(query, people) {
  const filters = {};
  const labels = {};
  const v = vocabulary(people);
  let raw = String(query || '').slice(0, 300).replace(/[‘’]/g, "'").replace(/,\s*or\s*$/i, ', oregon');

  const year = raw.match(/\bclass(?:\s+year)?(?:\s+of)?\s+'?(\d{4}|\d{2})\b/i) || raw.match(/\bgrad(?:uated|uates|s)?(?:\s+(?:in|of|from))?\s+'?(\d{4}|\d{2})\b/i)
    || raw.match(/(?:^|\s)'(\d{2})\b/) || raw.match(/\b((?:19[5-9]|20[0-4])\d)\b/);
  if (year) {
    const n = year[1];
    filters.gradYear = n.length === 4 ? n : String(Number(n) + (Number(n) > (new Date().getFullYear() % 100) + 8 ? 1900 : 2000));
    labels.gradYear = `Class of ${filters.gradYear}`;
    raw = raw.replace(year[0], ' ');
  }

  const tokens = raw.split(',').flatMap((part) => {
    const list = norm(part).split(' ').filter(Boolean).map((w) => ({ w }));
    if (list.length) list[list.length - 1].comma = true;
    return list;
  });
  const set = (key, hit) => {
    if (!hit) return;
    filters[key] = hit.value; labels[key] = hit.label;
    for (let j = hit.i; j < hit.i + hit.n; j++) tokens[j].used = true;
  };

  const isPlace = (p) => v.place.has(p);
  const company = (needsWork) => longest(v.company, tokens, (p, before) => {
    const atWork = /\b(work|works|worked|working) (at|for)$/.test(before) || /(^| )at$/.test(before);
    return needsWork ? /\bwork\w* (at|for)$/.test(before) : atWork || !(isPlace(p) || BROAD[p] || NARROW[p] || STOP.has(p) || v.roles.has(p));
  });
  set('company', company(true));
  set('college', longest(v.college, tokens, (p, before) => !isPlace(p) || /(went to|goes to|attended|studied at|graduated from|degree from)$/.test(before)));
  if (!filters.company) set('company', company(false));

  const place = longest(v.place, tokens, (p, before) => !NEEDS_IN.has(p) || IN.test(before.split(' ').pop()));
  if (place) {
    const eat = (re) => { while (tokens[place.i + place.n] && !tokens[place.i + place.n].used && re.test(tokens[place.i + place.n].w)) place.n += 1; };
    eat(/^(city|area|metro)$/);
    // A state after the town settles which one: "Portland, OR".
    const at = place.i + place.n;
    const next = tokens.slice(at, at + 2).filter((t) => !t.used).map((t) => t.w);
    const code = STATE_CODE[next.join(' ')] || STATE_CODE[next[0]] || ((tokens[at - 1].comma || next.length === 1) && next[0]?.length === 2 && STATES[next[0].toUpperCase()] && next[0].toUpperCase());
    if (code && !place.value.startsWith('state:')) {
      place.n += STATE_CODE[next.join(' ')] ? next.length : 1;
      if (place.value.includes('|') || metroFor(`${place.phrase}, ${code}`) !== place.value) {
        if (place.value.includes('|') || !METRO_WORDS[place.phrase]) { place.value = `${place.phrase}|${code}`; place.label = `${title(place.phrase)}, ${code}`; }
      }
    }
    eat(/^(usa|us)$/);
    set('place', place);
  } else {
    const i = tokens.findIndex((t, j) => !t.used && STATES[t.w.toUpperCase()] && (tokens.length === 1 ? !/^(in|or|me|hi|ok|md|pa|ma)$/.test(t.w) : tokens[j - 1]?.w === 'in'));
    if (i >= 0) { const code = tokens[i].w.toUpperCase(); set('place', { i, n: 1, value: `state:${code}`, label: title(STATES[code]) }); }
  }

  set('activity', longest(v.activity, tokens));

  const field = longest(new Map(Object.entries(BROAD).map(([p, f]) => [p, { value: f, label: INDUSTRIES[f] }])), tokens)
    || tokens.map((t, i) => ({ i, n: 1, w: stem(t.w), used: t.used })).filter((t) => !t.used && NARROW[t.w] && !v.roleWords.has(t.w)).map((t) => ({ ...t, value: NARROW[t.w], label: INDUSTRIES[NARROW[t.w]] }))[0];
  if (field) set('industry', field);
  else { const i = tokens.findIndex((t, j) => t.w === 'it' && tokens[j - 1]?.w === 'in'); if (i >= 0) set('industry', { i, n: 1, value: 'software', label: INDUSTRIES.software }); }

  const said = tokens.filter((t) => !STOP.has(t.w));
  return { filters, labels, rest: said.filter((t) => !t.used).map((t) => t.w), said };
}

/* ----------------------------------------------------------------- Results */

const profiles = new WeakMap();
function textOf(c) {
  if (!profiles.has(c)) {
    const { state } = cityOf(c.location);
    const text = [c.primaryCareer === 'Professional' ? '' : c.primaryCareer, c.company, ...(c.schools || []), ...(c.majors || []), c.location, STATES[state], c.metro,
      ...(c.jobs || []).flatMap((j) => [j.role, j.company]), ...(c.activities || []), ...(c.classes || []), c.highlight, ...openToLabels(c.openTo)].filter(Boolean).join(' | ');
    profiles.set(c, { name: norm(c.name).split(' '), text: ` ${norm(text)} ${norm(c.name)} ` });
  }
  return profiles.get(c);
}

/**
 * Who fits a search. If nobody fits all of it, the same words are tried as
 * plain text ("mobile developer" isn't about Mobile, AL). Failing that, the
 * parts that did mean something are used and `missed` says what was left out.
 */
export function search(people, { q = '', picked = {}, dropped = {} }) {
  const pool = people.filter((c) => passes(c, picked));
  const sides = q.replace(/,\s*or\s*$/i, ', oregon').split(/\s+or\s+/i).filter((s) => s.trim());
  if (sides.length > 1) {
    const either = new Set(sides.flatMap((s) => search(pool, { q: s, strict: true }).list));
    return { list: pool.filter((c) => either.has(c)), typed: {}, labels: {}, missed: '' };
  }

  const read = readSearch(q, people.length ? people : pool);
  const typed = Object.fromEntries(Object.entries(read.filters).filter(([k, v]) => !picked[k] && dropped[k] !== v && dropped[k] !== true));
  // One or two letters only count as a whole word ("HR" isn't in "Chris"),
  // unless no one has it, when it's probably the start of a longer one.
  const starts = (text, w) => text.includes(` ${w}`) || text.includes(` ${stem(w)}`);
  const whole = new Set(read.said.map((t) => t.w).filter((w) => w.length < 3 && pool.some((c) => textOf(c).text.includes(` ${w} `))));
  const has = (c, w) => (whole.has(w) ? textOf(c).text.includes(` ${w} `) : starts(textOf(c).text, w));
  const named = (c) => {
    const { name } = textOf(c);
    const other = read.said.filter((t) => !name.some((n) => (t.used || t.w.length < 2 ? n === t.w : n.startsWith(t.w))));
    if (!read.said.length || (!read.said.some((t) => t.w.length > 1))) return false;
    return !other.length || (read.said.length - other.length > 1 && other.every((t) => has(c, t.w)));
  };

  const result = (list, extra) => ({ list, typed, labels: read.labels, missed: '', ...extra });
  const exact = pool.filter((c) => named(c) || (passes(c, typed) && read.rest.every((w) => has(c, w))));
  if (exact.length || !q.trim() || !pool.length) return result(exact);

  if (!Object.keys(dropped).length && Object.keys(typed).length) {
    const plain = pool.filter((c) => read.said.every((t) => has(c, t.w)));
    if (plain.length && read.said.length) return result(plain, { typed: {} });
  }
  // "Not in Houston" can't be read as "in Houston".
  if (Object.keys(typed).length && read.rest.length && !read.rest.some((w) => /^(not|except|without|no)$/.test(w))) {
    const some = read.rest.filter((w) => pool.some((c) => passes(c, typed) && has(c, w)));
    const list = pool.filter((c) => passes(c, typed) && (some.length === read.rest.length || some.every((w) => has(c, w))));
    if (list.length) return result(list, { missed: read.rest.filter((w) => !some.includes(w)).join(' ') });
  }
  return result([]);
}
