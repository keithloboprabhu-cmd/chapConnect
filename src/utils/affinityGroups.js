// Affinity groups: niche communities where a few of your details overlap.
// Each group has a rule that finds Chaps who fit, and alumni can also join a
// group by hand (saved as ids in their profile's `groups`). Members are both.

const inMetro = (m) => (c) => c.metro === m;
const inField = (f) => (c) => c.industry === f;
const both = (...rules) => (c) => rules.every(r => r(c));

export const PRESET_GROUPS = [
  { id: 'sf-software', covers: 'software-san-francisco-bay-area', name: 'Software in the Bay Area', blurb: 'Engineers, PMs and founders around San Francisco.', rule: both(inField('software'), inMetro('San Francisco Bay Area')) },
  { id: 'nyc-finance', covers: 'finance-new-york-city', name: 'Finance in New York', blurb: 'Banking, investing and trading in NYC.', rule: both(inField('finance'), inMetro('New York City')) },
  { id: 'healthcare', name: 'Healthcare and pre-med', blurb: 'Doctors, nurses, researchers and anyone on the way there.', rule: inField('healthcare') },
  { id: 'women-stem', name: 'Women in STEM', blurb: 'Women in software, engineering, science and health.', rule: (c) => c.gender === 'female' && ['software', 'engineering', 'healthcare'].includes(c.industry) },
  { id: 'law', name: 'Law', blurb: 'Attorneys, law students and the legally curious.', rule: inField('law') },
  { id: 'consulting', name: 'Consulting', blurb: 'Strategy and management consultants.', rule: inField('consulting') },
  { id: 'austin', name: 'Still in Austin', blurb: 'Chaps who stayed, or came back.', rule: inMetro('Austin') },
  { id: 'founders', name: 'Founders', blurb: 'Started something? This is your table.', rule: (c) => /founder|co-founder|ceo|owner/i.test([c.primaryCareer, ...(c.jobs || []).map(j => j.role)].join(' ')) },
];

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/**
 * Presets plus groups discovered from the data: any college or metro that
 * several Chaps share in the same field becomes a group of its own.
 */
export function buildGroups(candidates, { minMembers = 2 } = {}) {
  const groups = PRESET_GROUPS.map(g => ({ ...g, kind: 'preset' }));
  // Presets also claim the discovered ids they duplicate.
  const seen = new Set(groups.flatMap(g => [g.id, g.covers].filter(Boolean)));
  const counts = new Map();
  const bump = (id, make) => { const e = counts.get(id) || { n: 0, make }; e.n += 1; counts.set(id, e); };
  for (const c of candidates) {
    if (c.primarySchool && c.primarySchool !== 'University') {
      bump(`college-${slug(c.primarySchool)}`, () => ({ name: `Chaps at ${c.primarySchool}`, blurb: `Westlake grads who went to ${c.primarySchool}.`, rule: (x) => x.primarySchool === c.primarySchool }));
    }
    if (c.metro && c.industry) {
      const field = c.industry.replace('_', ' ');
      bump(`${slug(c.industry)}-${slug(c.metro)}`, () => ({ name: `${field[0].toUpperCase()}${field.slice(1)} in ${c.metro}`, blurb: `Chaps working in ${field} around ${c.metro}.`, rule: (x) => x.industry === c.industry && x.metro === c.metro }));
    }
  }
  for (const [id, { n, make }] of counts) {
    if (n >= minMembers && !seen.has(id)) { groups.push({ id, kind: 'found', ...make() }); seen.add(id); }
  }
  return groups;
}

/** Members of a group: Chaps the rule finds plus anyone who joined it. */
export function groupMembers(group, matches) {
  return matches.filter(m => m.candidate.groups?.includes(group.id) || group.rule(m.candidate));
}
