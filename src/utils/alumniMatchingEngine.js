import { directoryProfiles, selectAll } from './supabaseClient.js';
import { canonicalSchool, COLLEGE_TIERS, KEYWORDS_BY_BLOCK } from './affinityTaxonomy.js';
import { toList, tagKey } from './westlakeHighlights.js';

// Field taxonomy keywords for domain matching
const FIELD_MAP = {
  software: ['software', 'developer', 'engineer', 'tech', 'coding', 'data', 'ai', 'machine learning', 'frontend', 'backend', 'fullstack', 'product manager', 'google', 'meta', 'microsoft', 'amazon', 'apple', 'stripe', 'nvidia', 'salesforce', 'oracle', 'netflix'],
  finance: ['finance', 'investment', 'banking', 'private equity', 'venture capital', 'analyst', 'wealth', 'accounting', 'hedge fund', 'goldman', 'morgan stanley', 'jpmorgan', 'j.p. morgan', 'blackrock', 'citadel', 'citi', 'bank of america', 'charles schwab'],
  consulting: ['consulting', 'consultant', 'mckinsey', 'bain', 'bcg', 'strategy', 'advisory'],
  healthcare: ['doctor', 'physician', 'medicine', 'medical', 'nurse', 'healthcare', 'clinical', 'hospital', 'residency', 'pharma', 'biotech'],
  law: ['law', 'attorney', 'lawyer', 'legal', 'counsel', 'litigation', 'jd'],
  education: ['teacher', 'professor', 'education', 'academic', 'principal', 'teaching', 'instructor'],
  marketing: ['marketing', 'brand', 'advertising', 'growth', 'pr', 'public relations', 'social media', 'creative'],
  engineering: ['mechanical', 'electrical', 'civil', 'aerospace', 'chemical', 'hardware', 'robotics'],
  real_estate: ['real estate', 'property', 'development', 'commercial real estate', 'broker', 'realtor'],
};

// Broad metro areas, so "Palo Alto" and "San Francisco" land in the same place.
const METROS = {
  'San Francisco Bay Area': ['san francisco', 'sf', 'bay area', 'oakland', 'berkeley', 'palo alto', 'mountain view', 'san jose', 'menlo park', 'sunnyvale', 'cupertino', 'redwood city', 'san mateo'],
  'New York City': ['new york', 'nyc', 'manhattan', 'brooklyn', 'queens', 'jersey city', 'hoboken'],
  'Austin': ['austin', 'bee cave', 'west lake hills', 'westlake', 'lakeway', 'round rock', 'cedar park', 'rollingwood', 'dripping springs'],
  'Dallas–Fort Worth': ['dallas', 'fort worth', 'plano', 'frisco', 'irving'],
  'Houston': ['houston', 'the woodlands', 'sugar land', 'katy'],
  'Los Angeles': ['los angeles', 'la', 'santa monica', 'pasadena', 'culver city', 'burbank'],
  'Seattle': ['seattle', 'bellevue', 'redmond', 'kirkland'],
  'Chicago': ['chicago', 'evanston'],
  'Boston': ['boston', 'cambridge', 'somerville'],
  'Washington, D.C.': ['washington dc', 'washington, d', 'd.c.', 'bethesda', 'alexandria'],
  'Denver': ['denver', 'boulder'],
};
export const METRO_STATES = {
  'San Francisco Bay Area': ['CA'], 'New York City': ['NY', 'NJ'], 'Austin': ['TX'], 'Dallas–Fort Worth': ['TX'], 'Houston': ['TX'], 'Los Angeles': ['CA'],
  'Seattle': ['WA'], 'Chicago': ['IL'], 'Boston': ['MA'], 'Washington, D.C.': ['DC', 'MD', 'VA'], 'Denver': ['CO'],
};
const STATE_NAMES = { california: 'CA', 'new york': 'NY', 'new jersey': 'NJ', texas: 'TX', washington: 'WA', illinois: 'IL', massachusetts: 'MA', maryland: 'MD', virginia: 'VA', colorado: 'CO', 'district of columbia': 'DC', louisiana: 'LA' };
// Too many places share these names to guess without a state.
const NEEDS_STATE = new Set(['cambridge', 'alexandria', 'katy', 'burbank', 'pasadena', 'manhattan']);

/** The metro area a city belongs to. The state counts: New Orleans, LA isn't Los Angeles. */
export function metroFor(location) {
  const parts = String(location || '').toLowerCase().replace(/\./g, '').split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1 && /^(usa?|united states( of america)?)$/.test(parts[parts.length - 1])) parts.pop();
  let [city = '', region = ''] = [parts[0], parts[parts.length - 1]];
  if (parts.length < 2) {
    // "Austin TX" and "Buffalo New York", but not "New York" on its own.
    const m = city.match(/^(.+?)\s+([a-z]{2}|california|new york|new jersey|texas|illinois|massachusetts|colorado|virginia|maryland)$/);
    const known = m && (STATE_NAMES[m[2]] || Object.values(STATE_NAMES).includes(m[2].toUpperCase()));
    [city, region] = known && city !== 'new york' ? [m[1], m[2]] : [city, ''];
  }
  region = region.replace(/\s+\d{5}(-\d{4})?$/, '');
  const state = STATE_NAMES[region] || region.toUpperCase();
  if (/^washington$/.test(city) && state === 'DC') return 'Washington, D.C.';
  for (const [metro, keys] of Object.entries(METROS)) {
    if (state && !METRO_STATES[metro].includes(state)) continue;
    const hit = keys.find((k) => (k === 'la' ? city === 'la' : new RegExp(`(^|[^a-z])${k.replace(/\./g, '')}([^a-z]|$)`).test(city)));
    if (hit && (state || !NEEDS_STATE.has(hit))) return metro;
  }
  return '';
}
export const METRO_NAMES = Object.keys(METROS);
export { FIELD_MAP, detectField };

function normalize(val) {
  if (Array.isArray(val)) return val.filter(Boolean).join(' ').toLowerCase();
  if (typeof val === 'string') return val.toLowerCase().trim();
  return '';
}

function detectField(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const [field, keywords] of Object.entries(FIELD_MAP)) {
    // Short ones only as whole words: "ai" is in "trainer" and "hair".
    if (keywords.some(k => (k.length <= 3 ? new RegExp(`\\b${k}\\b`).test(lower) : lower.includes(k)))) return field;
  }
  return null;
}

// Profile fields come from many versions of the app, and one that isn't plain
// text would take down every page that lists people.
const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const TEXT = new Set(['name', 'email', 'college', 'undergraduate_education', 'education', 'first_grad_education', 'second_grad_education', 'major', 'company', 'career', 'current_position', 'role', 'industry', 'location']);

export function extractAlumProfile(input) {
  let raw = Object.fromEntries(Object.entries(input || {}).map(([k, v]) => [k, TEXT.has(k) ? str(v) : v]));
  let meta = {};
  if (raw.post_grad_program && typeof raw.post_grad_program === 'string') {
    try { meta = JSON.parse(raw.post_grad_program) || {}; } catch { /* ignore */ }
    if (typeof meta !== 'object' || Array.isArray(meta)) meta = {};
  }

  for (const k of ['undergradCollege', 'firstGrad', 'secondGrad', 'undergradMajor', 'company', 'location', 'industry', 'metro', 'contactInfo', 'contactPlatform', 'westlakeHighlight', 'avatar', 'linkedin']) meta[k] = str(meta[k]);
  if (Array.isArray(meta.jobs)) meta.jobs = meta.jobs.filter(j => j && typeof j === 'object').map(j => ({ ...j, company: str(j.company), role: str(j.role), industry: str(j.industry) }));

  const schools = [
    raw.college,
    raw.undergraduate_education,
    raw.education,
    raw.first_grad_education,
    raw.second_grad_education,
    meta.undergradCollege,
    meta.firstGrad,
    meta.secondGrad,
  ].filter(Boolean);

  const majors = [
    raw.major,
    meta.undergradMajor,
  ].filter(Boolean);

  let company = raw.company || meta.company;
  if (!company && (raw.current_position || raw.career)) {
    // "Engineer at Dell", but not "Stay at home parent".
    const atMatch = (raw.current_position || raw.career || '').match(/(?<!stay[\s-])(?:\bat\b|@)\s+([^,]+)/i);
    if (atMatch) company = atMatch[1].trim();
  }

  if (Array.isArray(meta.jobs)) {
    // Only a job they still have. Older lists don't say, so the first one counts.
    const cur = meta.jobs.find(j => j?.current) || (meta.jobs.some(j => j && 'current' in j) ? null : meta.jobs[0]);
    if (cur?.company && !company) company = cur.company;
    if (cur?.role && !raw.career) raw = { ...raw, career: cur.role };
  }
  const careers = [
    raw.career,
    raw.current_position,
    raw.role,
    raw.industry,
    company,
  ].filter(Boolean);

  const locations = [
    raw.location,
    meta.location,
  ].filter(Boolean);

  // Westlake opened in 1969. Anything far outside that is a typo.
  const typedYear = parseInt(raw.grad_year || raw.gradYear, 10);
  const gradYear = typedYear >= 1960 && typedYear <= new Date().getFullYear() + 10 ? typedYear : null;

  // Work history. Newer profiles keep a list of jobs in the meta; older ones
  // have a single company and position, which become a one-job list.
  const jobs = (Array.isArray(meta.jobs) && meta.jobs.length
    ? meta.jobs
    : (company || raw.career || raw.current_position)
      ? [{ company, role: raw.career || raw.current_position || '', current: true }]
      : []
  ).filter(j => j && (j.company || j.role));
  const currentJob = jobs.find(j => j.current) || (jobs.some(j => 'current' in j) ? null : jobs[0]) || null;
  const lastJob = currentJob || jobs[0];
  const industry = meta.industry || lastJob?.industry
    // The job says more than the employer: a marketer at Dell works in marketing.
    || detectField(lastJob?.role || raw.career) || detectField([lastJob?.role, lastJob?.company, raw.career].join(' ')) || '';

  return {
    id: raw.id || raw.user_id,
    sourceId: raw.id,
    name: raw.name || 'Alum',
    email: raw.email || meta.contactInfo || '',
    contactPlatform: meta.contactPlatform || 'Email',
    contactInfo: meta.contactInfo || raw.email || '',
    schools,
    primarySchool: schools[0] || 'University',
    majors,
    primaryMajor: majors[0] || '',
    careers,
    primaryCareer: raw.career || raw.current_position || careers[0] || 'Professional',
    company,
    location: locations[0] || '',
    gradYear,
    activities: toList(raw.high_school_activities || raw.activities),
    classes: toList(raw.favorite_classes || raw.classes),
    highlight: meta.westlakeHighlight || '',
    avatar: meta.avatar || '',   // "color:look" mascot Chap, when they picked one
    openTo: Array.isArray(meta.openTo) ? meta.openTo.filter(x => typeof x === 'string') : [],
    // Said yes to students reaching out (onboarding's first preference). Only
    // these alumni are emailed about questions.
    contactConsent: !!meta.contactConsent,
    jobs,
    pastCompanies: jobs.filter(j => j !== currentJob).map(j => j.company).filter(Boolean),
    industry,
    metro: locations[0] ? metroFor(locations[0]) : (meta.metro || ''),
    // Students only: cities they might live in after college.
    targetCities: toList(meta.targetCities),
    groups: Array.isArray(meta.groups) ? meta.groups.filter(x => typeof x === 'string') : [],
    // For the profile drawer: the undergrad school on its own, and further
    // study as {school, degree, year}. Older profiles only have the one-line
    // labels, which become entries with just a school.
    undergrad: meta.undergradCollege || raw.college || raw.undergraduate_education || '',
    gradPrograms: (Array.isArray(meta.education) && meta.education.length
      ? meta.education.filter(g => g && typeof g === 'object').map(g => ({ school: str(g.school), degree: str(g.degree), year: str(g.year) }))
      : [meta.firstGrad || raw.first_grad_education, meta.secondGrad || raw.second_grad_education].filter(Boolean).map(s => ({ school: s }))
    ).filter(g => g && (g.school || g.degree)),
    linkedin: meta.linkedin || '',
    prominentConnector: !!(meta.prominentConnector || raw.is_prominent_connector),
    isStudent: raw.flow_type === 'student',
  };
}

/**
 * Score one alumnus against another alumnus.
 */
export function scoreAlumniPair(seeker, candidate) {
  let score = 0;
  const threads = [];
  const breakdown = {
    college: 0,
    field: 0,
    major: 0,
    location: 0,
    cohort: 0,
    activities: 0,
    classes: 0,
  };

  // 1. College / Alma Mater Matching (max 35)
  const seekerCanonSchools = seeker.schools.map(canonicalSchool).filter(Boolean);
  const candCanonSchools = candidate.schools.map(canonicalSchool).filter(Boolean);
  const sharedCanon = seekerCanonSchools.filter(s => candCanonSchools.includes(s));

  // Both need a real college listed; "University" is only a display fallback.
  const bothHaveCollege = seeker.schools.length > 0 && candidate.schools.length > 0;
  if (bothHaveCollege && (sharedCanon.length > 0 || seeker.primarySchool.toLowerCase() === candidate.primarySchool.toLowerCase())) {
    score += 35;
    breakdown.college = 35;
    threads.push(`You both went to ${candidate.primarySchool || seeker.primarySchool}`);
  } else {
    // Check college tier similarity
    const seekerTiers = new Set();
    const candTiers = new Set();
    for (const s of seeker.schools) {
      for (const tier of COLLEGE_TIERS) {
        if ((KEYWORDS_BY_BLOCK.collegeTier[tier.id] || []).some(k => s.toLowerCase().includes(k.trim()))) {
          seekerTiers.add(tier.id);
        }
      }
    }
    for (const s of candidate.schools) {
      for (const tier of COLLEGE_TIERS) {
        if ((KEYWORDS_BY_BLOCK.collegeTier[tier.id] || []).some(k => s.toLowerCase().includes(k.trim()))) {
          candTiers.add(tier.id);
        }
      }
    }
    const sharedTiers = [...seekerTiers].filter(t => candTiers.has(t));
    if (sharedTiers.length > 0) {
      score += 18;
      breakdown.college = 18;
      const tierObj = COLLEGE_TIERS.find(t => t.id === sharedTiers[0]);
      threads.push(tierObj ? `Similar colleges (${tierObj.label})` : 'Similar colleges');
    }
  }

  // 2. Current Field / Career Synergy (max 30)
  const seekerFieldText = seeker.careers.join(' ');
  const candFieldText = candidate.careers.join(' ');
  const seekerField = detectField(seekerFieldText);
  const candField = detectField(candFieldText);

  if (seekerField && candField && seekerField === candField) {
    score += 30;
    breakdown.field = 30;
    threads.push(`You both work in ${seekerField.replace('_', ' ')}`);
  } else if (seekerFieldText && candFieldText) {
    const sTokens = seekerFieldText.toLowerCase().split(/\s+/).filter(t => t.length > 3);
    const hasOverlap = sTokens.some(t => candFieldText.toLowerCase().includes(t));
    if (hasOverlap) {
      score += 20;
      breakdown.field = 20;
      threads.push('Similar line of work');
    }
  }

  // 3. Academic Major Synergy (max 20)
  const seekerMajor = normalize(seeker.majors);
  const candMajor = normalize(candidate.majors);
  if (seekerMajor && candMajor) {
    if (seekerMajor === candMajor || candMajor.includes(seekerMajor) || seekerMajor.includes(candMajor)) {
      score += 20;
      breakdown.major = 20;
      threads.push(`You both studied ${candidate.primaryMajor || seeker.primaryMajor}`);
    } else {
      const sMajTokens = seekerMajor.split(/\s+/).filter(t => t.length > 3);
      if (sMajTokens.some(t => candMajor.includes(t))) {
        score += 12;
        breakdown.major = 12;
        threads.push('Related majors');
      }
    }
  }

  // 4. Geographic / Location Synergy (max 10)
  const seekerLoc = normalize(seeker.location);
  const candLoc = normalize(candidate.location);
  if (seekerLoc && candLoc) {
    const sCity = seekerLoc.split(',')[0].trim();
    if (candLoc.includes(sCity) || seekerLoc.includes(candLoc.split(',')[0].trim())) {
      score += 10;
      breakdown.location = 10;
      threads.push(`You're both in ${candidate.location}`);
    }
  }
  // A student's "might live there after college" cities count for a little less.
  if (!breakdown.location && candLoc && seeker.targetCities?.length) {
    const candCity = candLoc.split(',')[0].trim();
    const candMetro = candidate.metro || metroFor(candidate.location);
    const hit = seeker.targetCities.find((c) => {
      const city = normalize(c).split(',')[0].trim();
      return city && (candLoc.includes(city) || city.includes(candCity) || (candMetro && metroFor(c) === candMetro));
    });
    if (hit) {
      score += 6;
      breakdown.location = 6;
      threads.push(`Lives in ${candidate.location}, a city you're considering`);
    }
  }

  // 5. Grad Year / Era Proximity (max 5)
  if (seeker.gradYear && candidate.gradYear) {
    const diff = Math.abs(seeker.gradYear - candidate.gradYear);
    if (diff === 0) {
      score += 5;
      breakdown.cohort = 5;
      threads.push(`Same class, ${seeker.gradYear}`);
    } else if (diff <= 3) {
      score += 4;
      breakdown.cohort = 4;
      threads.push('At Westlake around the same time');
    } else if (diff <= 6) {
      score += 2;
      breakdown.cohort = 2;
      threads.push(`${diff} classes apart`);
    }
  }

  // 6. Same team or club at Westlake (max 8)
  const asList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map(a => String(a).trim()).filter(Boolean);
  const candActs = new Set(asList(candidate.activities).map(tagKey));
  const sharedActs = asList(seeker.activities).filter(a => candActs.has(tagKey(a)));
  if (sharedActs.length > 0) {
    score += 8;
    breakdown.activities = 8;
    threads.push(`You both did ${sharedActs.slice(0, 2).join(' and ')} at Westlake`);
  }

  // 7. Same favourite class (max 4)
  const candClasses = new Set(asList(candidate.classes).map(tagKey));
  const sharedClasses = asList(seeker.classes).filter(c => candClasses.has(tagKey(c)));
  if (sharedClasses.length > 0) {
    score += 4;
    breakdown.classes = 4;
    threads.push(`You both loved ${sharedClasses[0]}`);
  }

  // If minimal overlap was detected, provide a graceful baseline thread
  if (threads.length === 0) {
    threads.push('Westlake grad, like you');
    score = 15;
  }

  return {
    score: Math.min(100, Math.round(score)),
    breakdown,
    threads,
  };
}

/**
 * Fetch alumni candidates from mentors and user_profiles, then score and rank.
 */
export async function findAlumniMatches(userProfile, options = {}) {
  // onProblem: called if other members couldn't be loaded, since the list then
  // looks the same as there being none.
  const { limit = 6, excludedIds = [], onProblem } = options;
  const seeker = extractAlumProfile(userProfile);
  // You, if your own row comes back. Someone else can have your name, so it
  // takes the same class year too.
  const isMe = (row) => [row.id, row.user_id].some((id) => id && [userProfile.id, userProfile.user_id].includes(id))
    || (str(row.name).toLowerCase() === seeker.name.toLowerCase() && String(row.grad_year || '') === String(seeker.gradYear || ''));

  // 1. Fetch from user_profiles (other registered alumni) and mentors
  const [alumniRes, mentorsRes] = await Promise.all([
    directoryProfiles('id, user_id, name, grad_year, college, major, career, company, location, post_grad_program, flow_type, high_school_activities, favorite_classes, post_grad_school'),
    selectAll(
      'mentors',
      'id, name, grad_year, college, education, first_grad_education, second_grad_education, current_position, location, role',
    ),
  ]);

  if (alumniRes.error) onProblem?.(alumniRes.error);

  const candidates = [];
  const seenIds = new Set(excludedIds.map(String));

  // Parse registered alumni
  for (const row of alumniRes.data || []) {
    const candId = String(row.id || row.user_id || '');
    if (!candId || seenIds.has(candId) || isMe(row)) continue;
    seenIds.add(candId);

    let extracted;
    // One damaged profile shouldn't empty everyone's list.
    try { extracted = extractAlumProfile(row); } catch (e) { console.warn('[matching] skipped a profile', e?.message); continue; }
    candidates.push({
      ...extracted,
      raw: row,
      isRegisteredUser: true,
    });
  }

  // Parse mentors table (1,150+ real Westlake alumni in main database)
  for (const row of mentorsRes.data || []) {
    const candId = `m-${row.id}`;
    if (!row.id || seenIds.has(candId) || isMe({ ...row, id: null, grad_year: row.grad_year || seeker.gradYear })) continue;
    seenIds.add(candId);

    const extracted = extractAlumProfile({
      id: candId,
      name: row.name,
      grad_year: row.grad_year,
      college: row.college,
      education: row.education,
      first_grad_education: row.first_grad_education,
      second_grad_education: row.second_grad_education,
      career: row.current_position || row.role,
      current_position: row.current_position,
      location: row.location,
    });
    candidates.push({
      ...extracted,
      raw: row,
      isRegisteredUser: false,
    });
  }

  // Score candidates
  const scored = candidates.map(cand => {
    const result = scoreAlumniPair(seeker, cand);
    return {
      candidate: cand,
      score: result.score,
      threads: result.threads,
      breakdown: result.breakdown,
    };
  });

  // Sort by highest score first, tie-breaking by exact college match then cohort proximity
  scored.sort((a, b) => b.score - a.score || (b.candidate.gradYear || 0) - (a.candidate.gradYear || 0));

  return scored.slice(0, limit);
}
