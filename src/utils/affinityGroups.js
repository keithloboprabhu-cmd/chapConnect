// Groups: Chaps who share one thing, such as a city, a college, a line of work,
// a Westlake team or club, or a decade. Each group has a rule that finds the
// Chaps who fit, and alumni can also join one by hand (saved as ids in their
// profile's `groups`); members are both. Every group also has a small board
// for posts (see groupPostsStore.js).
//
// The catalog aims for groups big enough to be worth joining and specific
// enough to mean something: a metro rather than a state, a sport rather than
// "athletes", a decade rather than a single class. A group nobody fits yet
// stays out of the list until someone does (see GroupsView).
//
// Ids are stored in profiles, so keep them stable. The first seven groups
// (sf-software, nyc-finance, healthcare, law, consulting, austin, founders)
// predate this catalog.

import { schoolName } from './introductions.js';
import { canMentionActivity, isBlank, isPrivate, isPrivateSchool, tagKey } from './westlakeHighlights.js';

export const GROUP_TYPES = [
  { id: 'city', label: 'Cities and regions', many: 'cities and regions', tone: 'oak' },
  { id: 'college', label: 'Colleges', many: 'colleges', tone: 'navy' },
  { id: 'career', label: 'Careers', many: 'careers', tone: 'gold' },
  { id: 'westlake', label: 'Westlake teams and clubs', many: 'teams and clubs', tone: 'red' },
  { id: 'year', label: 'Class years', many: 'class years', tone: 'navy' },
];
export const TYPE_LABEL = Object.fromEntries(GROUP_TYPES.map(t => [t.id, t.label]));

// ---- Rule helpers -----------------------------------------------------------

const lower = (s) => String(s || '').toLowerCase();
const any = (...rules) => (c) => rules.some(r => r(c));
const both = (...rules) => (c) => rules.every(r => r(c));
// Everything someone has said about their work, current and past.
const workText = (c) => [c.primaryCareer, c.company, ...(c.jobs || []).flatMap(j => [j.role, j.company])].filter(Boolean).join(' ');
const field = (...keys) => (c) => keys.includes(lower(c.industry));
const role = (re) => (c) => re.test(workText(c));
const inMetro = (m) => (c) => c.metro === m;
const livesIn = (...places) => (c) => places.some(p => lower(c.location).includes(p));

// Short school names ("MIT", "ACC") must match as words, or "Smith" counts as MIT.
const schoolMatcher = (keys) => {
  const res = keys.map(k => (k.length <= 4 ? new RegExp(`\\b${k}\\b`) : null));
  return (s) => keys.some((k, i) => (res[i] ? res[i].test(s) : s.includes(k)));
};
const schoolsOf = (c) => [...new Set((c.schools || []).map(lower).filter(Boolean))];
const atSchool = (...keys) => {
  const test = schoolMatcher(keys);
  return (c) => schoolsOf(c).some(test);
};

const did = (...activities) => {
  const keys = new Set(activities.map(tagKey));
  return (c) => (c.activities || []).some(a => keys.has(tagKey(a)));
};

// "Marfa, TX" is in Texas; "Reykjavik, Iceland" is abroad; a bare "Austin"
// can't be placed.
export const STATES = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california', CO: 'colorado', CT: 'connecticut',
  DE: 'delaware', DC: 'district of columbia', FL: 'florida', GA: 'georgia', HI: 'hawaii', ID: 'idaho', IL: 'illinois',
  IN: 'indiana', IA: 'iowa', KS: 'kansas', KY: 'kentucky', LA: 'louisiana', ME: 'maine', MD: 'maryland',
  MA: 'massachusetts', MI: 'michigan', MN: 'minnesota', MS: 'mississippi', MO: 'missouri', MT: 'montana',
  NE: 'nebraska', NV: 'nevada', NH: 'new hampshire', NJ: 'new jersey', NM: 'new mexico', NY: 'new york',
  NC: 'north carolina', ND: 'north dakota', OH: 'ohio', OK: 'oklahoma', OR: 'oregon', PA: 'pennsylvania',
  RI: 'rhode island', SC: 'south carolina', SD: 'south dakota', TN: 'tennessee', TX: 'texas', UT: 'utah',
  VT: 'vermont', VA: 'virginia', WA: 'washington', WV: 'west virginia', WI: 'wisconsin', WY: 'wyoming',
};
const STATE_BY_NAME = Object.fromEntries(Object.entries(STATES).map(([code, name]) => [name, code]));

export function placeOf(location) {
  const parts = String(location || '').split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length > 2 && /^(usa?|u\.s\.a?\.?|united states( of america)?)$/i.test(parts[parts.length - 1])) parts.pop();
  if (parts.length < 2) return { state: '', abroad: false };
  const last = parts[parts.length - 1];
  const code = last.replace(/\./g, '').replace(/\s+\d{5}(-\d{4})?$/, '').toUpperCase();
  if (STATES[code]) return { state: code, abroad: false };
  if (STATE_BY_NAME[last.toLowerCase()]) return { state: STATE_BY_NAME[last.toLowerCase()], abroad: false };
  return { state: '', abroad: true };
}
const inStates = (...codes) => (c) => codes.includes(placeOf(c.location).state);

// ---- Cities and regions -----------------------------------------------------

const BIG_TEXAS = ['Austin', 'Dallas–Fort Worth', 'Houston'];
const inSanAntonio = livesIn('san antonio', 'boerne', 'new braunfels');

const CITY_GROUPS = [
  { id: 'austin', name: 'Austin', blurb: 'Chaps living in Austin, from Westlake and Lakeway to Round Rock and Dripping Springs.', rule: inMetro('Austin') },
  { id: 'city-dallas-fort-worth', name: 'Dallas–Fort Worth', blurb: 'Dallas, Fort Worth, Plano, Frisco and Irving.', rule: inMetro('Dallas–Fort Worth') },
  { id: 'city-houston', name: 'Houston', blurb: 'Houston, The Woodlands, Sugar Land and Katy.', rule: inMetro('Houston') },
  { id: 'city-san-antonio', name: 'San Antonio', blurb: 'San Antonio, Boerne and New Braunfels.', rule: inSanAntonio },
  { id: 'city-new-york', name: 'New York City', blurb: 'Manhattan, Brooklyn, Queens, Jersey City and Hoboken.', rule: inMetro('New York City') },
  { id: 'city-bay-area', name: 'San Francisco Bay Area', blurb: 'San Francisco, Oakland, Palo Alto, San Jose and the rest of the Bay.', rule: inMetro('San Francisco Bay Area') },
  { id: 'city-los-angeles', name: 'Los Angeles', blurb: 'Los Angeles, Santa Monica, Pasadena, Culver City and Burbank.', rule: inMetro('Los Angeles') },
  { id: 'city-seattle', name: 'Seattle', blurb: 'Seattle, Bellevue, Redmond and Kirkland.', rule: inMetro('Seattle') },
  { id: 'city-chicago', name: 'Chicago', blurb: 'Chicago and Evanston.', rule: inMetro('Chicago') },
  { id: 'city-boston', name: 'Boston', blurb: 'Boston, Cambridge and Somerville.', rule: inMetro('Boston') },
  { id: 'city-washington-dc', name: 'Washington, D.C.', blurb: 'D.C., Bethesda and Alexandria.', rule: inMetro('Washington, D.C.') },
  { id: 'city-denver', name: 'Denver', blurb: 'Denver and Boulder.', rule: inMetro('Denver') },
  { id: 'city-nashville', name: 'Nashville', blurb: 'Nashville, Franklin and Brentwood.', rule: livesIn('nashville', 'franklin, tn', 'brentwood, tn') },
  { id: 'city-atlanta', name: 'Atlanta', blurb: 'Atlanta, Decatur and Marietta.', rule: livesIn('atlanta', 'decatur, ga', 'marietta') },
  { id: 'city-san-diego', name: 'San Diego', blurb: 'San Diego and La Jolla.', rule: livesIn('san diego', 'la jolla') },
  { id: 'city-phoenix', name: 'Phoenix', blurb: 'Phoenix, Scottsdale and Tempe.', rule: livesIn('phoenix', 'scottsdale', 'tempe') },
  { id: 'city-miami', name: 'Miami', blurb: 'Miami, Miami Beach and Coral Gables.', rule: livesIn('miami', 'coral gables') },
  { id: 'region-texas', name: 'Elsewhere in Texas', blurb: 'Texas outside Austin, Dallas–Fort Worth, Houston and San Antonio.', rule: (c) => placeOf(c.location).state === 'TX' && !BIG_TEXAS.includes(c.metro) && !inSanAntonio(c) },
  { id: 'region-south', name: 'The South', blurb: 'From Oklahoma and Louisiana to Florida and Virginia.', rule: inStates('OK', 'AR', 'LA', 'MS', 'AL', 'TN', 'KY', 'GA', 'FL', 'SC', 'NC', 'VA', 'WV') },
  { id: 'region-northeast', name: 'The Northeast', blurb: 'From D.C. and Maryland up to Maine, New York City and Boston included.', rule: inStates('NY', 'NJ', 'PA', 'CT', 'RI', 'MA', 'VT', 'NH', 'ME', 'DE', 'MD', 'DC') },
  { id: 'region-midwest', name: 'The Midwest', blurb: 'From Ohio and Michigan to Kansas and the Dakotas, Chicago included.', rule: inStates('IL', 'IN', 'IA', 'KS', 'MI', 'MN', 'MO', 'NE', 'ND', 'OH', 'SD', 'WI') },
  { id: 'region-mountain', name: 'The Mountain West', blurb: 'Colorado, Utah, Idaho, Montana, Wyoming, Nevada, Arizona and New Mexico.', rule: inStates('CO', 'ID', 'MT', 'WY', 'UT', 'NV', 'AZ', 'NM') },
  { id: 'region-west-coast', name: 'The West Coast', blurb: 'California, Oregon and Washington, plus Alaska and Hawaii.', rule: inStates('CA', 'OR', 'WA', 'AK', 'HI') },
  { id: 'region-abroad', name: 'Living abroad', blurb: 'Chaps who live outside the United States.', rule: (c) => placeOf(c.location).abroad },
];

// ---- Colleges ---------------------------------------------------------------
// Groups of schools. Single schools come from the data (see buildGroups).

const COLLEGE_GROUPS = [
  { id: 'college-ivy-league', name: 'Ivy League', blurb: 'Brown, Columbia, Cornell, Dartmouth, Harvard, Penn, Princeton and Yale.', rule: atSchool('brown university', 'columbia university', 'cornell', 'dartmouth', 'harvard', 'university of pennsylvania', 'upenn', 'princeton', 'yale') },
  { id: 'college-texas-private', name: 'Texas private colleges', blurb: 'Rice, SMU, TCU, Baylor, Trinity, Southwestern and St. Edward\'s.', rule: atSchool('rice university', 'southern methodist', 'smu', 'texas christian', 'tcu', 'baylor', 'trinity university', 'southwestern university', 'st. edward', 'st edward') },
  { id: 'college-sec', name: 'SEC schools outside Texas', blurb: 'Alabama, Arkansas, Auburn, Florida, Georgia, LSU, Ole Miss, Oklahoma, Tennessee, Vanderbilt and the rest.', rule: atSchool('university of alabama', 'auburn', 'university of arkansas', 'university of florida', 'university of georgia', 'university of kentucky', 'louisiana state', 'lsu', 'university of mississippi', 'ole miss', 'mississippi state', 'university of missouri', 'university of oklahoma', 'university of south carolina', 'university of tennessee', 'vanderbilt') },
  { id: 'college-big-ten', name: 'Big Ten', blurb: 'Michigan, Ohio State, Northwestern, Wisconsin, USC, UCLA and the rest of the conference.', rule: atSchool('university of michigan', 'michigan state', 'ohio state', 'penn state', 'pennsylvania state', 'northwestern university', 'university of wisconsin', 'university of illinois', 'indiana university', 'purdue', 'university of iowa', 'university of minnesota', 'university of nebraska', 'university of maryland', 'rutgers', 'university of southern california', 'usc', 'ucla', 'university of california, los angeles', 'university of oregon', 'university of washington') },
  { id: 'college-tech', name: 'Engineering and tech schools', blurb: 'MIT, Caltech, Georgia Tech, Carnegie Mellon, Harvey Mudd, RPI and Mines.', rule: atSchool('massachusetts institute of technology', 'mit', 'california institute of technology', 'caltech', 'georgia institute of technology', 'georgia tech', 'carnegie mellon', 'harvey mudd', 'rensselaer', 'colorado school of mines') },
  { id: 'college-liberal-arts', name: 'Liberal arts colleges', blurb: 'Sewanee, Davidson, Rhodes, Colorado College, Pomona, Williams and other small colleges.', rule: atSchool('sewanee', 'university of the south', 'davidson college', 'rhodes college', 'colorado college', 'pomona', 'claremont mckenna', 'williams college', 'amherst college', 'middlebury', 'bowdoin', 'swarthmore', 'wellesley', 'carleton college', 'kenyon', 'grinnell', 'washington and lee', 'vassar', 'occidental', 'macalester') },
  { id: 'college-arts', name: 'Art, music and design schools', blurb: 'Juilliard, Berklee, RISD, Pratt, SCAD, CalArts, Parsons and other conservatories.', rule: atSchool('juilliard', 'berklee', 'rhode island school of design', 'risd', 'pratt institute', 'savannah college of art', 'scad', 'calarts', 'california institute of the arts', 'parsons', 'conservatory', 'curtis institute', 'school of music', 'art institute') },
  { id: 'college-academies', name: 'Service academies', blurb: 'Annapolis, West Point, the Air Force Academy and the Coast Guard Academy.', rule: atSchool('naval academy', 'military academy', 'west point', 'air force academy', 'coast guard academy', 'merchant marine academy') },
  { id: 'college-abroad', name: 'College abroad', blurb: 'Edinburgh, St Andrews, Oxford, Cambridge, McGill and other universities outside the US.', rule: atSchool('edinburgh', 'st andrews', 'st. andrews', 'university of oxford', 'oxford university', 'university of cambridge', 'cambridge university', 'london school of economics', 'university college london', 'king\'s college london', 'imperial college', 'mcgill', 'university of toronto', 'trinity college dublin', 'sciences po', 'bocconi') },
  { id: 'college-community', name: 'Community college', blurb: 'Chaps who started at ACC or another community college.', rule: atSchool('community college', 'acc') },
  { id: 'college-law-school', name: 'Law school', blurb: 'Chaps who went on to law school.', rule: atSchool('law school', 'school of law', 'college of law', 'jd') },
  { id: 'college-med-school', name: 'Medical school', blurb: 'Chaps who went on to medical school.', rule: atSchool('medical school', 'school of medicine', 'college of medicine', 'medical college', 'med school') },
  { id: 'college-mba', name: 'MBA programs', blurb: 'Chaps who went back for an MBA.', rule: atSchool('mba', 'business school', 'graduate school of business') },
];

// ---- Careers ----------------------------------------------------------------

const tech = any(field('software'), role(/software|developer|data scien|machine learning|product manag|\bai\b/i));
const finance = any(field('finance'), role(/financ|invest|banker|banking|private equity|venture|wealth|trader|accountant/i));
const healthcare = any(field('healthcare'), role(/doctor|physician|surgeon|nurse|cardiolog|pediatric|medical|medicine|dentist|pharmac|therapist|clinical/i));
const energy = role(/energy|\boil\b|\bgas\b|petroleum|solar|\bwind\b|battery|utility|exxon|chevron|conoco/i);
const government = any(field('government'), role(/legislat|policy|chief of staff|congress|senat|diplomat|foreign service|city council|government/i));
const entertainment = any(field('arts'), role(/artist|dancer|actor|actress|musician|aerialist|\bfilm|novelist|composer|choreograph|singer|painter|oscar/i));

const CAREER_GROUPS = [
  { id: 'tech', name: 'Tech and software', blurb: 'Engineers, product managers, data scientists and founders in tech.', rule: tech },
  { id: 'finance', name: 'Finance and investing', blurb: 'Banking, investing, private equity, wealth management and accounting.', rule: finance },
  { id: 'consulting', name: 'Consulting', blurb: 'Management, strategy and technology consultants.', rule: any(field('consulting'), role(/consult|engagement manager/i)) },
  { id: 'healthcare', name: 'Healthcare and medicine', blurb: 'Doctors, nurses, dentists, researchers and students headed to medical school.', rule: healthcare },
  { id: 'law', name: 'Law', blurb: 'Attorneys, judges, clerks and law students.', rule: any(field('law'), role(/attorney|lawyer|law clerk|counsel|paralegal|judge|litigat/i)) },
  { id: 'education', name: 'Education', blurb: 'Teachers, professors and school leaders.', rule: any(field('education'), role(/teacher|professor|principal|lecturer|superintendent/i)) },
  { id: 'marketing', name: 'Marketing and advertising', blurb: 'Brand, growth, advertising, PR and communications.', rule: any(field('marketing'), role(/marketing|brand|advertis|public relations|communications/i)) },
  { id: 'engineering', name: 'Engineering', blurb: 'Mechanical, electrical, civil, aerospace and chemical engineers.', rule: any(field('engineering'), role(/mechanical|electrical|civil engineer|aerospace|propulsion|battery engineer|chemical engineer|structural/i)) },
  { id: 'real-estate', name: 'Real estate', blurb: 'Agents, brokers, developers and investors.', rule: any(field('real_estate'), role(/real estate|realtor|broker|property/i)) },
  { id: 'energy', name: 'Energy', blurb: 'Oil and gas, renewables, batteries and utilities.', rule: energy },
  { id: 'science', name: 'Science and research', blurb: 'Scientists and researchers in labs, universities and companies.', rule: role(/scientist|research|biologist|chemist|physicist|astronomer|geologist|ecologist|astronaut/i) },
  { id: 'government', name: 'Government and policy', blurb: 'Public servants, legislative staff, diplomats and policy people.', rule: government },
  { id: 'arts-entertainment', name: 'Arts and entertainment', blurb: 'Artists, musicians, performers, writers and people in film and TV.', rule: entertainment },
  { id: 'media', name: 'Media and journalism', blurb: 'Reporters, editors, producers and writers.', rule: any(field('media'), role(/reporter|journalist|editor|producer|writer|podcast|broadcast/i)) },
  { id: 'military', name: 'Military and veterans', blurb: 'Chaps who serve or served in the armed forces.', rule: any(field('military'), role(/\barmy\b|\bnavy\b|naval|marine corps|air force|coast guard|veteran|submarine|military/i)) },
  { id: 'sports-careers', name: 'Working in sports', blurb: 'Pro athletes, coaches, trainers and people who work in sports.', rule: any(field('sports'), role(/athlete|coach|trainer|athletic director/i)) },
  { id: 'agriculture', name: 'Agriculture and ranching', blurb: 'Ranchers, farmers, winemakers and agriculture scientists.', rule: any(field('agriculture'), role(/ranch|farm|beekeep|agricultur|vineyard|winery|viticult/i)) },
  { id: 'faith', name: 'Faith and ministry', blurb: 'Pastors, priests, chaplains and people working in ministry.', rule: any(field('ministry'), role(/priest|pastor|minister|chaplain|rabbi|imam/i)) },
  { id: 'retail', name: 'Retail and consumer brands', blurb: 'Retail, consumer products and e-commerce.', rule: any(field('retail'), role(/retail|merchandis|e-commerce/i)) },
  { id: 'founders', name: 'Founders and owners', blurb: 'Chaps who started a company or run their own business.', rule: role(/founder|\bowner\b|entrepreneur/i) },
  // A line of work in one city: specific, and usually big enough.
  { id: 'sf-software', covers: 'software-san-francisco-bay-area', name: 'Tech in the Bay Area', blurb: 'Engineers, PMs and founders around San Francisco.', rule: both(tech, inMetro('San Francisco Bay Area')) },
  { id: 'austin-tech', covers: 'software-austin', name: 'Tech in Austin', blurb: 'Engineers, PMs and founders in Austin.', rule: both(tech, inMetro('Austin')) },
  { id: 'nyc-finance', covers: 'finance-new-york-city', name: 'Finance in New York', blurb: 'Banking, investing and trading in New York.', rule: both(finance, inMetro('New York City')) },
  { id: 'dallas-finance', covers: 'finance-dallas-fort-worth', name: 'Finance in Dallas', blurb: 'Banking, investing and private equity in Dallas–Fort Worth.', rule: both(finance, inMetro('Dallas–Fort Worth')) },
  { id: 'houston-energy', name: 'Energy in Houston', blurb: 'Oil and gas, renewables and utilities in Houston.', rule: both(energy, inMetro('Houston')) },
  { id: 'houston-medicine', covers: 'healthcare-houston', name: 'Medicine in Houston', blurb: 'Doctors, nurses and researchers around the Texas Medical Center.', rule: both(healthcare, inMetro('Houston')) },
  { id: 'dc-government', name: 'Government in D.C.', blurb: 'Policy, legislative and federal work in Washington.', rule: both(government, inMetro('Washington, D.C.')) },
  { id: 'la-entertainment', name: 'Entertainment in Los Angeles', blurb: 'Film, TV, music and performing in LA.', rule: both(entertainment, inMetro('Los Angeles')) },
];

// ---- Westlake teams and clubs ------------------------------------------------

const westlake = (id, name, activities, blurb) => ({ id: `wl-${id}`, name, blurb, rule: did(...activities) });
const played = (sport) => `Chaps who played ${sport} at Westlake.`;

const WESTLAKE_GROUPS = [
  westlake('football', 'Football', ['Football'], played('football')),
  westlake('basketball', 'Basketball', ['Basketball'], played('basketball')),
  westlake('baseball-softball', 'Baseball and softball', ['Baseball', 'Softball'], played('baseball or softball')),
  westlake('soccer', 'Soccer', ['Soccer'], played('soccer')),
  westlake('volleyball', 'Volleyball', ['Volleyball'], played('volleyball')),
  westlake('swim', 'Swimming, diving and water polo', ['Swimming and diving', 'Water polo'], 'Chaps who swam, dove or played water polo at Westlake.'),
  westlake('track', 'Track and cross country', ['Track and field', 'Cross country'], 'Chaps who ran track or cross country at Westlake.'),
  westlake('tennis', 'Tennis', ['Tennis'], played('tennis')),
  westlake('golf', 'Golf', ['Golf'], played('golf')),
  westlake('lacrosse', 'Lacrosse', ['Lacrosse'], played('lacrosse')),
  westlake('cheer-dance', 'Cheer and dance', ['Cheer', 'Dance team', 'Dance'], 'Cheerleaders, the dance team and dancers.'),
  westlake('combat', 'Wrestling, fencing and martial arts', ['Wrestling', 'Fencing', 'Martial arts'], 'Chaps who wrestled, fenced or trained in martial arts.'),
  // The club sports, in pairs and fours that go together, so no group is
  // one team of a few people or one catch-all of sixteen.
  westlake('rugby-ultimate', 'Rugby and ultimate', ['Rugby', 'Ultimate frisbee'], 'Chaps who played rugby or ultimate frisbee at Westlake.'),
  westlake('hockey', 'Hockey and field hockey', ['Hockey', 'Field hockey'], 'Chaps who played ice hockey or field hockey at Westlake.'),
  westlake('rowing-sailing', 'Rowing and sailing', ['Rowing', 'Sailing'], 'Chaps who rowed or sailed at Westlake.'),
  westlake('outdoor', 'Climbing, cycling, skiing and riding', ['Climbing', 'Cycling', 'Skiing', 'Equestrian'], 'Climbers, cyclists, skiers and riders.'),
  westlake('gym', 'Gymnastics and powerlifting', ['Gymnastics', 'Powerlifting'], 'Gymnasts and powerlifters.'),
  westlake('small-clubs', 'Archery, bowling, badminton and table tennis', ['Archery', 'Bowling', 'Badminton', 'Table tennis'], 'Chaps from the smaller club teams.'),
  westlake('esports', 'Esports', ['Esports'], 'Chaps who competed in esports at Westlake.'),
  westlake('band', 'Band and color guard', ['Band', 'Marching band', 'Jazz band', 'Color guard', 'Mariachi'], 'Marching band, jazz band, color guard and mariachi.'),
  westlake('orchestra-choir', 'Orchestra and choir', ['Orchestra', 'Choir'], 'Chaps who played in the orchestra or sang in a choir.'),
  westlake('theatre', 'Theatre, improv and stage crew', ['Theatre', 'Musical theatre', 'Improv', 'Stage crew'], 'Actors, improvisers and the crew behind the shows.'),
  westlake('visual-arts', 'Art, photography and film', ['Ceramics', 'Digital art', 'Painting and drawing', 'Photography', 'Film'], 'Painters, potters, photographers and filmmakers.'),
  westlake('writing', 'Newspaper, yearbook and writing', ['Newspaper', 'Yearbook', 'Literary magazine', 'Creative writing', 'Spoken word', 'Book club'], 'The newspaper, yearbook, literary magazine and writers.'),
  westlake('debate', 'Debate, mock trial and Model UN', ['Debate', 'Mock trial', 'Model UN'], 'Chaps who argued cases, resolutions and motions.'),
  westlake('stem', 'Robotics and STEM clubs', ['Robotics', 'Coding club', 'Science Olympiad', 'Math club', 'Chess club'], 'Robotics, coding club, Science Olympiad, math and chess.'),
  westlake('service', 'Student council and service clubs', ['Student council', 'National Honor Society', 'Key Club', 'Community service', 'Peer tutoring', 'Mentoring'], 'Student council, NHS, Key Club, tutoring and service.'),
  westlake('business', 'DECA, FBLA and business club', ['DECA', 'FBLA', 'Business club'], 'Chaps who competed in DECA or FBLA or ran the business club.'),
  westlake('hosa', 'HOSA', ['HOSA'], 'Chaps who were in HOSA, the health science club.'),
  westlake('ffa-environment', 'FFA and environmental club', ['FFA', 'Environmental club'], 'Chaps from FFA and the environmental club.'),
  westlake('culture', 'Cultural and language clubs', ['Cultural club', 'Language club'], 'Chaps from Westlake\'s cultural and language clubs.'),
  westlake('faith', 'Faith groups', ['Faith group'], 'Chaps who were in a faith group at Westlake.'),
  westlake('gsa', 'Gender and Sexuality Alliance', ['Gender and Sexuality Alliance'], 'Chaps who were in the GSA at Westlake.'),
];

// ---- Class years ------------------------------------------------------------

const YEAR_GROUPS = [1970, 1980, 1990, 2000, 2010, 2020].map(start => ({
  id: `class-${start}s`,
  name: `${start}s grads`,
  blurb: `Classes of ${start} to ${start + 9}.`,
  rule: (c) => !c.isStudent && c.gradYear >= start && c.gradYear <= start + 9,
}));

const typed = (type, list) => list.map(g => ({ ...g, type, kind: 'preset' }));
export const PRESET_GROUPS = [
  ...typed('city', CITY_GROUPS),
  ...typed('college', COLLEGE_GROUPS),
  ...typed('career', CAREER_GROUPS),
  ...typed('westlake', WESTLAKE_GROUPS),
  ...typed('year', YEAR_GROUPS),
];

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const FIELD_LABEL = {
  software: 'Tech', finance: 'Finance', consulting: 'Consulting', healthcare: 'Healthcare', law: 'Law',
  education: 'Education', marketing: 'Marketing', engineering: 'Engineering', real_estate: 'Real estate',
};

/**
 * The catalog plus groups found in the data: every college that several Chaps
 * went to, and every field-and-city pair that several Chaps share.
 */
export function buildGroups(candidates, { minMembers = 2 } = {}) {
  const groups = PRESET_GROUPS.slice();
  // Presets also claim the found ids they duplicate.
  const seen = new Set(groups.flatMap(g => [g.id, g.covers].filter(Boolean)));
  const counts = new Map();
  const bump = (id, make) => { const e = counts.get(id) || { n: 0, make }; e.n += 1; counts.set(id, e); };
  for (const c of candidates) {
    for (const school of new Set((c.schools || []).map(s => String(s).trim()).filter(s => s && s !== 'University'))) {
      const key = lower(school);
      bump(`college-${slug(school)}`, () => ({ type: 'college', name: school, blurb: `Westlake grads who went to ${school}.`, rule: (x) => schoolsOf(x).includes(key) }));
    }
    const label = FIELD_LABEL[lower(c.industry)];
    if (c.metro && label) {
      const ind = lower(c.industry);
      bump(`${slug(ind)}-${slug(c.metro)}`, () => ({ type: 'career', name: `${label} in ${c.metro}`, blurb: `Chaps working in ${label.toLowerCase()} around ${c.metro}.`, rule: (x) => lower(x.industry) === ind && x.metro === c.metro }));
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

/** Every group a member's own profile fits and hasn't joined, by kind, then biggest first. */
export function groupsThatFit(groups, self, joined = []) {
  const order = Object.fromEntries(GROUP_TYPES.map((t, i) => [t.id, i]));
  return groups
    .filter(g => !joined.includes(g.id) && g.rule(self))
    .sort((a, b) => order[a.type] - order[b.type] || b.members.length - a.members.length);
}

// A group needs this many other people before it's listed or suggested:
// joining a list of one is nothing to come back for.
export const ENOUGH = 3;
const PRIVATE_GROUPS = new Set(['wl-faith', 'wl-gsa', 'wl-culture', 'faith']);
const lead = (name) => (/^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

// Why a group fits, from the profile itself.
function reasonFor(group, self) {
  if (group.type === 'westlake') {
    // The one of your activities this group is for.
    const mine = (self.activities || []).find(x => canMentionActivity(x) && group.rule({ ...self, activities: [x] }));
    return mine ? `You listed ${lead(mine)}` : '';
  }
  if (group.type === 'college') {
    const mine = (self.schools || []).find(s => group.rule({ ...self, schools: [s] }));
    return mine && !isPrivateSchool(mine) && !isBlank(mine) ? `You went to ${schoolName(mine)}` : '';
  }
  if (group.type === 'city') return self.location && !isBlank(self.location.split(',')[0]) ? `You live in ${self.location.split(',')[0]}` : '';
  if (group.type === 'career') {
    const job = self.primaryCareer;
    return job && job !== 'Professional' && job !== self.company && !isBlank(job) && !isPrivate(job) ? `Your job is listed as ${lead(job)}` : '';
  }
  return self.gradYear ? `You graduated in ${self.gradYear}` : '';
}

/**
 * A few groups to join right after signing up: one of each kind first (a
 * Westlake team or club, your city, your college, your work), the most
 * specific one that still has people in it. Groups that would point out
 * someone's faith, sexuality or background are never suggested; they're on the
 * Groups page for anyone who wants them. `groups` need their `members`.
 */
export function suggestGroups(groups, self, joined = [], limit = 3) {
  const fits = groupsThatFit(groups, self, joined)
    .filter(g => !PRIVATE_GROUPS.has(g.id) && !(g.type === 'college' ? isPrivateSchool : isPrivate)(g.name) && g.members.length >= ENOUGH)
    .map(g => ({ group: g, why: reasonFor(g, self) }))
    .filter(x => x.why)
    .sort((a, b) => a.group.members.length - b.group.members.length);
  const kinds = ['westlake', 'city', 'college', 'career', 'year'].map(t => fits.filter(x => x.group.type === t));
  const out = [];
  for (let i = 0; out.length < limit && kinds.some(k => k[i]); i++) {
    for (const k of kinds) if (k[i] && out.length < limit) out.push(k[i]);
  }
  return out;
}
