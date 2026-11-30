// Demo alumni for trying ChapConnect offline. Every Chap is rolled at random:
// college, major, job and city are drawn independently, so you get a Google
// economist who studied divinity at Baylor and lives in Mississippi, or a
// Texas state employee in Anchorage. Colleges are weighted so a few cluster
// (the Trails map needs some well-walked trails); everything else is uniform.
//
// Load them from the browser console in dev:  ccSeedDemoAlumni()      (40 Chaps)
//                                             ccSeedDemoAlumni(80)
//                                             ccSeedStandoutAlumni()  (33 high flyers from top-10 schools, added on top)
//                                             ccClearDemoAlumni()     (removes both)
// Demo rows are the ones whose user_id starts with "demo-".

import { ACTIVITY_GROUPS, CLASS_GROUPS } from './westlakeHighlights.js';
import { OPEN_TO } from './openTo.js';

const KEY = 'cc_offline_user_profiles';

const FIRST = ['Avery', 'Beau', 'Camila', 'Dashiell', 'Elena', 'Fitz', 'Greer', 'Hollis', 'Imani', 'Jules', 'Kofi', 'Lupe', 'Marisol', 'Nash', 'Odette', 'Pilar', 'Quinn', 'Rhett', 'Saoirse', 'Tobias', 'Ursula', 'Vikram', 'Wren', 'Xochitl', 'Yusuf', 'Zelda', 'Bodhi', 'Caroline', 'Deacon', 'Esme', 'Gus', 'Harper', 'Ines', 'Jasper', 'Keiko', 'Luca', 'Mae', 'Navid', 'Ottilie', 'Priya', 'Ramon', 'Sloane', 'Thaddeus', 'Vivian', 'Wade', 'Yara'];
const LAST = ['Abernathy', 'Bautista', 'Castellanos', 'Delacroix', 'Eriksen', 'Fairweather', 'Gutierrez', 'Hargrove', 'Iwasaki', 'Jablonski', 'Kowalczyk', 'Lindqvist', 'McAllister', 'Nakamura', 'Okafor', 'Pemberton', 'Quintero', 'Rasmussen', 'Szabo', 'Thibodeaux', 'Underwood', 'Villanueva', 'Whitfield', 'Xu', 'Yarborough', 'Zamora', 'Boudreaux', 'Calloway', 'Dunleavy', 'Esposito', 'Fontenot', 'Gallagher', 'Holloway', 'Kincaid', 'Larkspur', 'Mendoza', 'Nightingale', 'Oyelaran', 'Prudhomme', 'Rutledge'];

// [college, weight]. Heavier ones become the well-walked trails.
const COLLEGES = [
  ['University of Texas at Austin', 7], ['Texas A&M University', 5], ['Baylor University', 4], ['University of Mississippi', 3],
  ['Stanford University', 2], ['Juilliard School', 1], ['United States Naval Academy', 1], ['University of Alaska Fairbanks', 1],
  ['Sorbonne University', 1], ['Austin Community College', 2], ['Texas Tech University', 2], ['Rice University', 2],
  ['Louisiana State University', 1], ['Reed College', 1], ['University of Hawaii at Manoa', 1], ['Clown College of Sarasota', 1],
  ['Massachusetts Institute of Technology', 1], ['Southern Methodist University', 2], ['Texas Christian University', 2], ['University of Edinburgh', 1],
  ['Sewanee: The University of the South', 1], ['Colorado School of Mines', 1], ['Berklee College of Music', 1], ['Harvard University', 1],
];
const MAJORS = ['Divinity', 'Marine Biology', 'Medieval Studies', 'Petroleum Engineering', 'Dance', 'Economics', 'Classics', 'Viticulture',
  'Ceramics', 'Astrophysics', 'Rangeland Ecology', 'Accounting', 'Puppetry', 'Mechanical Engineering', 'French Literature', 'Nursing',
  'Philosophy', 'Turfgrass Science', 'Computer Science', 'Jazz Trombone', 'Linguistics', 'Agricultural Economics', 'Film', 'Ornithology',
  'Political Science', 'Forensic Chemistry', 'Russian', 'Landscape Architecture', 'Kinesiology', 'Art History'];

// [company, role, industry]. Industry is a key the search and Trails know, or a plain label.
const JOBS = [
  ['Google', 'Economist', 'software'], ['Texas Comptroller of Public Accounts', 'Revenue analyst', 'Government'], ['NASA Johnson Space Center', 'Flight controller', 'engineering'],
  ["Buc-ee's", 'Regional operations manager', 'Retail'], ['US Forest Service', 'Wildland firefighter', 'Government'], ['Goldman Sachs', 'Associate', 'finance'],
  ['San Antonio Spurs', 'Team chaplain', 'Sports'], ['Blue Origin', 'Propulsion engineer', 'engineering'], ['Self-employed', 'Beekeeper', 'Agriculture'],
  ['McKinsey & Company', 'Engagement manager', 'consulting'], ['Mayo Clinic', 'Pediatric nurse', 'healthcare'], ['Whole Foods Market', 'Cheese buyer', 'Retail'],
  ['Texas Parks and Wildlife', 'Park ranger', 'Government'], ['Dell Technologies', 'Product manager', 'software'], ['St. Jude', 'Research scientist', 'healthcare'],
  ['Cirque du Soleil', 'Aerialist', 'Arts'], ['Baker Botts', 'Patent attorney', 'law'], ['Teach For America', 'Fourth grade teacher', 'education'],
  ['Compass', 'Real estate agent', 'real_estate'], ['Ogilvy', 'Creative director', 'marketing'], ['Alaska Department of Fish and Game', 'Salmon biologist', 'Government'],
  ['Tesla', 'Battery engineer', 'engineering'], ['Episcopal Diocese of Texas', 'Priest', 'Ministry'], ['Netflix', 'Data scientist', 'software'],
  ['US Navy', 'Submarine officer', 'Military'], ['Austin City Limits', 'Stage manager', 'Arts'], ['Bain & Company', 'Consultant', 'consulting'],
  ['H-E-B', 'Tortilla line supervisor', 'Retail'], ['Smithsonian Institution', 'Fossil preparator', 'education'], ['Charles Schwab', 'Financial advisor', 'finance'],
  ['Self-employed', 'Rodeo clown', 'Sports'], ['Epic Systems', 'Software developer', 'software'], ['Lone Star Ranch', 'Ranch manager', 'Agriculture'],
  ['Texas Legislature', 'Legislative aide', 'Government'], ['Pixar', 'Lighting artist', 'Arts'], ['Deloitte', 'Tax manager', 'consulting'],
];
const CITIES = ['Tupelo, MS', 'Anchorage, AK', 'Juneau, AK', 'Boise, ID', 'Fargo, ND', 'Burlington, VT', 'Honolulu, HI', 'Marfa, TX', 'Austin, TX',
  'Lubbock, TX', 'New Orleans, LA', 'Brooklyn, NY', 'Missoula, MT', 'Santa Fe, NM', 'Duluth, MN', 'Asheville, NC', 'Paris, France',
  'Reykjavik, Iceland', 'Cheyenne, WY', 'Sedona, AZ', 'Bar Harbor, ME', 'Oxford, MS', 'San Francisco, CA', 'Wichita, KS', 'Nashville, TN',
  'Houston, TX', 'Tokyo, Japan', 'Galveston, TX', 'Bozeman, MT', 'Savannah, GA'];
const HIGHLIGHTS = ['Played the tuba at every home game in a cape.', 'Still holds the record for most library fines.', 'Ran the student store like a hedge fund.',
  'Directed the spring musical from a broken leg.', 'Started the cheese club. It had four members and a budget.', 'Kicked the winning field goal, then missed the bus home.',
  'Was voted most likely to move to Alaska. Did.', '', '', '', ''];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const some = (a, min, max) => [...a].sort(() => Math.random() - 0.5).slice(0, min + Math.floor(Math.random() * (max - min + 1)));
function weighted(list) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of list) { r -= w; if (r <= 0) return v; }
  return list[0][0];
}

export function makeDemoAlumni(n = 40) {
  const activities = ACTIVITY_GROUPS.flatMap((g) => g.items);
  const classes = CLASS_GROUPS.flatMap((g) => g.items);
  const used = new Set();
  return Array.from({ length: n }, (_, i) => {
    let name;
    do { name = `${pick(FIRST)} ${pick(LAST)}`; } while (used.has(name) && used.size < FIRST.length * LAST.length);
    used.add(name);
    const college = weighted(COLLEGES);
    const major = pick(MAJORS);
    const [company, role, industry] = pick(JOBS);
    const location = pick(CITIES);
    const gradYear = 1985 + Math.floor(Math.random() * 41);
    const id = `demo-${i}-${Math.random().toString(36).slice(2, 7)}`;
    const meta = {
      undergradCollege: college, undergradMajor: major, company, industry, location,
      jobs: [{ company, role, industry, location, current: true }],
      openTo: some(OPEN_TO.map((o) => o.id), 0, 3),
      prominentConnector: Math.random() < 0.15,
      westlakeHighlight: pick(HIGHLIGHTS),
    };
    return {
      id, user_id: id, name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      grad_year: gradYear, college, major, career: role, company, location,
      flow_type: 'post_college',
      high_school_activities: some(activities, 1, 3),
      favorite_classes: some(classes, 1, 2),
      post_grad_school: 'ALUMNI_METADATA',
      post_grad_program: JSON.stringify(meta),
    };
  });
}

// High flyers: top-10 schools (Duke most of all) and big jobs, still rolled
// independently, so the Duke divinity grad can be a Goldman partner in Tupelo.
const TOP_COLLEGES = [
  ['Duke University', 10], ['Princeton University', 2], ['Massachusetts Institute of Technology', 2], ['Harvard University', 2],
  ['Stanford University', 2], ['Yale University', 2], ['California Institute of Technology', 1], ['Johns Hopkins University', 1],
  ['Northwestern University', 1], ['University of Pennsylvania', 2], ['Columbia University', 1], ['University of Chicago', 1],
];
const BIG_JOBS = [
  ['Goldman Sachs', 'Partner', 'finance'], ['Federal Reserve Bank of Dallas', 'Chief economist', 'finance'], ['Sequoia Capital', 'General partner', 'finance'],
  ['Johns Hopkins Hospital', 'Chief of neurosurgery', 'healthcare'], ['NASA', 'Astronaut', 'engineering'], ['Supreme Court of the United States', 'Law clerk', 'law'],
  ['The New York Times', 'Pulitzer-winning investigative reporter', 'Media'], ['Apple', 'Vice president of AI', 'software'], ['SpaceX', 'Director of launch', 'engineering'],
  ['Self-founded fusion startup', 'Founder and CEO', 'engineering'], ['American Ballet Theatre', 'Principal dancer', 'Arts'], ['Team USA Rowing', 'Olympic silver medalist', 'Sports'],
  ['Blackstone', 'Managing director', 'finance'], ['McKinsey & Company', 'Senior partner', 'consulting'], ['Mayo Clinic', 'Head of pediatric cardiology', 'healthcare'],
  ['Wachtell, Lipton, Rosen & Katz', 'Partner', 'law'], ['Michelin-starred restaurant', 'Chef and owner', 'Hospitality'], ['US Senate', 'Chief of staff', 'Government'],
  ['Pixar', 'Oscar-winning director', 'Arts'], ['OpenAI', 'Research lead', 'software'], ['Texas Rangers', 'General manager', 'Sports'],
  ['Moderna', 'Chief scientific officer', 'healthcare'], ['Duke Energy', 'Chief executive', 'engineering'], ['US Department of State', 'Ambassador to Iceland', 'Government'],
  ['Tesla', 'Head of battery research', 'engineering'], ['Nvidia', 'Distinguished engineer', 'software'], ['Bridgewater Associates', 'Co-chief investment officer', 'finance'],
  ['Self-employed', 'Bestselling novelist', 'Arts'], ['World Bank', 'Lead economist', 'Government'], ['Cleveland Clinic', 'Transplant surgeon', 'healthcare'],
];
const STANDOUT_HIGHLIGHTS = ['Won state in debate and has not lost an argument since.', 'Ran the 1600 in 4:09 and the yearbook in their spare time.',
  'Built a satellite in AP Physics. It still orbits, technically.', 'Valedictorian who skipped graduation for a robotics final.',
  'Started three clubs; one is now a company.', 'National Merit Scholar who still brags about the cafeteria queso.',
  'Captained soccer to state, then got a perfect SAT the same month.', 'Turned down Juilliard for a Duke lacrosse scholarship.'];

export function makeStandoutAlumni(n = 33, taken = new Set()) {
  const activities = ACTIVITY_GROUPS.flatMap((g) => g.items);
  const classes = CLASS_GROUPS.flatMap((g) => g.items);
  return Array.from({ length: n }, (_, i) => {
    let name, tries = 0;
    do { name = `${pick(FIRST)} ${pick(LAST)}`; tries++; } while (taken.has(name) && tries < 200);
    taken.add(name);
    const college = weighted(TOP_COLLEGES);
    const major = pick(MAJORS);
    const [company, role, industry] = pick(BIG_JOBS);
    const location = pick(CITIES);
    const gradYear = 1980 + Math.floor(Math.random() * 38);
    const id = `demo-star-${i}-${Math.random().toString(36).slice(2, 7)}`;
    const meta = {
      undergradCollege: college, undergradMajor: major, company, industry, location,
      jobs: [{ company, role, industry, location, current: true }],
      openTo: some(OPEN_TO.map((o) => o.id), 1, 4),
      prominentConnector: Math.random() < 0.45,
      westlakeHighlight: pick(STANDOUT_HIGHLIGHTS),
    };
    return {
      id, user_id: id, name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      grad_year: gradYear, college, major, career: role, company, location,
      flow_type: 'post_college',
      high_school_activities: some(activities, 2, 4),
      favorite_classes: some(classes, 1, 3),
      post_grad_school: 'ALUMNI_METADATA',
      post_grad_program: JSON.stringify(meta),
    };
  });
}

function readRows() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

/** Replace the everyday demo Chaps with a fresh random batch. High flyers stay. */
export function seedDemoAlumni(n = 40) {
  const keep = readRows().filter((r) => !String(r.user_id || '').startsWith('demo-') || String(r.user_id).startsWith('demo-star-'));
  localStorage.setItem(KEY, JSON.stringify([...keep, ...makeDemoAlumni(n)]));
  return `${n} random Chaps seeded. Reload to see them.`;
}

/** Add (or reroll) the high flyers on top of whatever else is there. */
export function seedStandoutAlumni(n = 33) {
  const keep = readRows().filter((r) => !String(r.user_id || '').startsWith('demo-star-'));
  const taken = new Set(keep.map((r) => r.name));
  localStorage.setItem(KEY, JSON.stringify([...keep, ...makeStandoutAlumni(n, taken)]));
  return `${n} high-flying Chaps added. Reload to see them.`;
}

/** Remove every demo Chap, leaving real offline profiles alone. */
export function clearDemoAlumni() {
  const keep = readRows().filter((r) => !String(r.user_id || '').startsWith('demo-'));
  localStorage.setItem(KEY, JSON.stringify(keep));
  return 'Demo Chaps removed. Reload to see the change.';
}
