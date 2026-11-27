import { FIELD_MAP, METRO_NAMES, metroFor } from './alumniMatchingEngine.js';
import { canonicalSchool } from './affinityTaxonomy.js';

// Turns a plain-English search ("Indian male at Google who went to Arkansas")
// into structured filters. It runs in the browser with no API key: words are
// matched against the directory's own companies, colleges and cities, plus a
// small vocabulary for fields, gender and background. Anything it cannot place
// stays as free text and is matched against names, roles and schools.

const GENDER = {
  female: ['women', 'woman', 'female', 'females', 'girls', 'she', 'her'],
  male: ['men', 'man', 'male', 'males', 'guys', 'he', 'him'],
  'non-binary': ['non-binary', 'nonbinary', 'enby'],
};

// Background words map to the options alumni can choose in their profile.
export const BACKGROUNDS = ['Asian', 'South Asian', 'Black', 'Hispanic or Latino', 'Middle Eastern or North African', 'Native American', 'Pacific Islander', 'White', 'Multiracial'];
const BACKGROUND_WORDS = {
  'South Asian': ['indian', 'south asian', 'pakistani', 'bangladeshi', 'sri lankan', 'nepali', 'desi'],
  Asian: ['asian', 'chinese', 'korean', 'japanese', 'vietnamese', 'filipino', 'taiwanese'],
  Black: ['black', 'african american', 'african'],
  'Hispanic or Latino': ['hispanic', 'latino', 'latina', 'latinx', 'latine', 'mexican'],
  'Middle Eastern or North African': ['middle eastern', 'arab', 'persian', 'iranian', 'lebanese'],
  'Native American': ['native american', 'indigenous'],
  'Pacific Islander': ['pacific islander', 'hawaiian'],
  White: ['white', 'caucasian'],
  Multiracial: ['multiracial', 'mixed race', 'biracial'],
};

export const INDUSTRIES = {
  software: 'Software', finance: 'Finance', consulting: 'Consulting', healthcare: 'Healthcare',
  law: 'Law', education: 'Education', marketing: 'Marketing', engineering: 'Engineering', real_estate: 'Real estate',
};
const INDUSTRY_EXTRA = { software: ['tech', 'swe', 'programming'], healthcare: ['pre-med', 'premed', 'med school', 'nursing'], finance: ['ib', 'banker', 'bankers'] };

const STOP = new Set(['a', 'an', 'the', 'who', 'that', 'went', 'go', 'goes', 'to', 'at', 'in', 'of', 'and', 'with', 'works', 'working', 'work', 'is', 'are', 'from', 'for', 'people', 'alumni', 'alums', 'chaps', 'chap', 'grads', 'living', 'lives', 'based', 'studied', 'study', 'class', 'attended', 'who\'s', 'whos', 'me', 'find', 'show', 'any', 'someone', 'anyone']);

const has = (text, phrase) => new RegExp(`(^|[^a-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text);

/**
 * @param {string} query
 * @param {Array} candidates  extracted alumni profiles (match.candidate)
 * @returns {{ filters: object, chips: Array<{key,label}>, rest: string }}
 */
export function parseSmartQuery(query, candidates = []) {
  let text = ` ${String(query || '').toLowerCase().replace(/[’']/g, "'")} `;
  const filters = {};
  const chips = [];
  const take = (phrase) => { text = text.replace(new RegExp(`(^|[^a-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[^a-z]|$)`), '$1 '); };
  const add = (key, value, label) => { if (!filters[key]) { filters[key] = value; chips.push({ key, label: label || value }); } };

  // Class year: "class of 2015", "'15", "2015"
  const year = text.match(/class of (\d{4})|(?:^|\s)'(\d{2})(?=\s)|(?:^|\s)((?:19|20)\d{2})(?=\s)/);
  if (year) {
    const y = year[1] || year[3] || (year[2] && `20${year[2]}`);
    add('gradYear', y, `Class of ${y}`);
    text = text.replace(year[0], ' ');
  }

  // Background before gender, so "indian male" keeps both.
  for (const [bg, words] of Object.entries(BACKGROUND_WORDS)) {
    const w = words.find(x => has(text, x));
    if (w) { add('background', bg); take(w); break; }
  }
  for (const [g, words] of Object.entries(GENDER)) {
    const w = words.find(x => has(text, x));
    if (w) { add('gender', g, g === 'female' ? 'Women' : g === 'male' ? 'Men' : 'Non-binary'); take(w); break; }
  }

  // Companies, colleges and cities straight from the directory, longest first
  // so "Goldman Sachs" wins over "Goldman".
  const uniq = (arr) => [...new Set(arr.filter(Boolean).map(String))].sort((a, b) => b.length - a.length);
  const companies = uniq(candidates.flatMap(c => [c.company, ...(c.pastCompanies || [])]));
  for (const co of companies) {
    if (co.length > 1 && has(text, co.toLowerCase())) { add('company', co); take(co.toLowerCase()); break; }
  }

  const colleges = uniq(candidates.flatMap(c => c.schools || []));
  const collegeHit = colleges.find(s => has(text, s.toLowerCase()))
    || colleges.find(s => {
      // "Arkansas" should find "University of Arkansas".
      const core = s.toLowerCase().replace(/university of |the |college|university|institute of technology/g, '').trim();
      return core.length > 3 && has(text, core);
    });
  if (collegeHit) {
    add('college', canonicalSchool(collegeHit) || collegeHit, collegeHit);
    const core = collegeHit.toLowerCase().replace(/university of |the |college|university|institute of technology/g, '').trim();
    take(has(text, collegeHit.toLowerCase()) ? collegeHit.toLowerCase() : core);
  }

  // Metro first ("bay area", "sf"), then any exact city in the directory.
  const metroWord = [' bay area ', ' sf ', ' nyc ', ' new york ', ' san francisco ', ' la ', ' dc ', ' d.c. ']
    .find(w => text.includes(w));
  const metroFromWords = metroWord ? metroFor(metroWord) : '';
  const metroHit = metroFromWords || METRO_NAMES.find(m => has(text, m.toLowerCase().split(/[,–]/)[0].trim()));
  if (metroHit) {
    add('metro', metroHit);
    if (metroWord) take(metroWord.trim()); else take(metroHit.toLowerCase().split(/[,–]/)[0].trim());
  } else {
    const city = uniq(candidates.map(c => c.location)).find(l => has(text, l.toLowerCase().split(',')[0]));
    if (city) { add('location', city); take(city.toLowerCase().split(',')[0]); }
  }

  for (const [field, words] of Object.entries(FIELD_MAP)) {
    const all = [...(INDUSTRY_EXTRA[field] || []), ...words].sort((a, b) => b.length - a.length);
    const w = all.find(x => x.length > 2 && has(text, x));
    if (w) { add('industry', field, INDUSTRIES[field]); take(w); break; }
  }

  const rest = text.split(/\s+/).filter(w => w && !STOP.has(w)).join(' ');
  return { filters, chips, rest };
}

/** Does an alum pass every parsed filter? */
export function matchesSmart(c, filters, rest) {
  if (filters.gradYear && String(c.gradYear) !== String(filters.gradYear)) return false;
  if (filters.background && c.background !== filters.background) return false;
  if (filters.gender && c.gender !== filters.gender) return false;
  if (filters.company) {
    const co = filters.company.toLowerCase();
    if (![c.company, ...(c.pastCompanies || [])].some(x => String(x || '').toLowerCase() === co)) return false;
  }
  if (filters.college && !(c.schools || []).some(s => (canonicalSchool(s) || s) === filters.college)) return false;
  if (filters.metro && c.metro !== filters.metro) return false;
  if (filters.location && c.location !== filters.location) return false;
  if (filters.industry && c.industry !== filters.industry) return false;
  if (rest) {
    const hay = [c.name, c.primaryCareer, c.company, ...(c.schools || []), c.primaryMajor, c.minor, c.location, ...(c.jobs || []).map(j => `${j.role} ${j.company}`)].join(' ').toLowerCase();
    if (!rest.split(' ').every(w => hay.includes(w))) return false;
  }
  return true;
}
