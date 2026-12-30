// What an alum did at Westlake, kept to the highlights. The caps keep the
// onboarding step quick and make every pick count when Chaps are matched.

export const MAX_ACTIVITIES = 5;
export const MAX_CLASSES = 3;
export const HIGHLIGHT_MAX = 90;

// People type their own involvements and classes; nothing is offered as a
// preset. Entries are kept as typed and can be cleaned up and grouped later on
// the server. These lists only give each group its label and example, and
// give the dev demo seeder something to draw from.
const az = (list) => [...list].sort((a, b) => a.localeCompare(b));

export const ACTIVITY_GROUPS = [
  {
    label: 'Sports',
    placeholder: 'e.g. Soccer',
    items: az(['Archery', 'Badminton', 'Baseball', 'Basketball', 'Bowling', 'Cheer', 'Climbing', 'Cross country',
      'Cycling', 'Dance team', 'Equestrian', 'Esports', 'Fencing', 'Field hockey', 'Football', 'Golf', 'Gymnastics',
      'Hockey', 'Lacrosse', 'Martial arts', 'Powerlifting', 'Rowing', 'Rugby', 'Sailing', 'Skiing', 'Soccer',
      'Softball', 'Swimming and diving', 'Table tennis', 'Tennis', 'Track and field', 'Ultimate frisbee',
      'Volleyball', 'Water polo', 'Wrestling']),
  },
  {
    label: 'Arts',
    placeholder: 'e.g. Choir',
    items: az(['Band', 'Ceramics', 'Choir', 'Color guard', 'Creative writing', 'Dance', 'Digital art', 'Film',
      'Improv', 'Jazz band', 'Literary magazine', 'Mariachi', 'Marching band', 'Musical theatre', 'Orchestra',
      'Painting and drawing', 'Photography', 'Spoken word', 'Stage crew', 'Theatre']),
  },
  {
    label: 'Clubs',
    placeholder: 'e.g. Key Club',
    items: az(['Book club', 'Business club', 'Chess club', 'Coding club', 'Community service', 'Cultural club',
      'DECA', 'Debate', 'Environmental club', 'Faith group', 'FBLA', 'FFA', 'Gender and Sexuality Alliance',
      'HOSA', 'Key Club', 'Language club', 'Math club', 'Mentoring', 'Mock trial', 'Model UN',
      'National Honor Society', 'Newspaper', 'Peer tutoring', 'Robotics', 'Science Olympiad', 'Student council',
      'Yearbook']),
  },
];

// Broad subjects rather than course names, so nobody's school path is ranked.
export const CLASS_GROUPS = [
  {
    label: 'Classes',
    placeholder: 'e.g. AP Calculus BC',
    items: az(['Anatomy', 'Architecture', 'Art', 'Biology', 'Business', 'Chemistry', 'Chinese', 'Computer science',
      'Culinary arts', 'Dance', 'Economics', 'Engineering', 'English', 'Environmental science', 'French',
      'German', 'Government', 'Health science', 'History', 'Journalism', 'Latin', 'Math', 'Music',
      'Personal finance', 'Photography', 'Physical education', 'Physics', 'Psychology', 'Sign language',
      'Sociology', 'Spanish', 'Statistics', 'Theatre', 'Writing']),
  },
];

// A comparison key, so older picks still match the broader names used now:
// "Track & Field" and "Track and field", "AP Biology" and "Biology".
const ALIASES = { track: 'track and field', 'swim and dive': 'swimming and diving', 'theatre arts': 'theatre', 'student government': 'student council' };
export function tagKey(value) {
  const k = String(value || '').toLowerCase().replace(/&/g, 'and').replace(/theater/g, 'theatre').replace(/^(ap|honors|ib|pre-ap)\s+/, '')
    .replace(/\s+/g, ' ').trim();
  return ALIASES[k] || k;
}

// What the app may point out about a person, or suggest a group from. People type
// their own entries, and a team, class, employer or job can say something about
// their faith, sexuality, background or health. No list of private words is ever
// complete, so activities and classes are only mentioned if they're ones we
// offer. Anything else stays on the profile, where the person put it.
const PRIVATE = /faith|gender|sexualit|cultur|religio|christ\b|christian|catholic|baptist|methodist|lutheran|presbyterian|episcopal|evangel|church|minist(ry|ries|er)|gospel|bible|biblical|theolog|divinity|seminar(y|ies)|rabbi|synagogue|temple|mosque|islam|muslim|jewish|yeshiva|hindu|sikh|buddh|diocese|parish|pastor|priest|chaplain|missionar|deacon|imam\b|worship|lgbt|queer|\bgay\b|lesbian|\btrans|\bpride\b|\bgsa\b|\bfca\b|rehab|recovery|\bsober|disab|chinese|korean|sign language/i;
export const isPrivate = (value) => PRIVATE.test(String(value || ''));

// Plenty of ordinary colleges have a church in their history or their name (SMU,
// TCU), and plenty of towns do too, so for those only a school that trains
// clergy counts.
export const isPrivateSchool = (value) => /seminar(y|ies)|theolog|divinity|yeshiva|rabbinical|bible (college|institute)/i.test(String(value || ''));

const OFFERED = new Set(ACTIVITY_GROUPS.flatMap((g) => g.items).filter((x) => !isPrivate(x)).map(tagKey));
export const canMentionActivity = (value) => OFFERED.has(tagKey(value));

// Course names vary ("AP Calculus BC"), so a class counts if it names a subject.
const SUBJECT = new RegExp(`\\b(${[...CLASS_GROUPS.flatMap((g) => g.items), 'calculus', 'precalculus', 'algebra', 'geometry', 'literature'].join('|')})\\b`, 'i');
export const canMentionClass = (value) => SUBJECT.test(String(value || '')) && !isPrivate(value);

// What people type when there's no answer.
export const isBlank = (value) => /^\W*$|^(n\/?a|none|null|nil|undefined|unknown|other|tbd|remote|various|anywhere|retired|unemployed|not (listed|working|applicable)|self|self[- ]employed|freelance\w*)$/i.test(String(value ?? '').trim());

// Answers that are real but say nothing two people could share: "You both went
// to Undecided", "You both work at Student".
export const isVague = (value) => isBlank(value) || /^(undecided|undeclared|gap year|did not (attend|go).*|didn.?t (attend|go).*|none yet|not yet|no college|college|university|high school|westlake( high school| hs)?|m\.?b\.?a\.?|ph\.?d\.?|j\.?d\.?|m\.?d\.?|students?|home ?makers?|stay[- ]at[- ]home.*|(at |working from )?home|between jobs|job (seeker|seeking|hunting).*|looking.*|stealth.*|start-?up|private( practice)?|confidential|military|consulting|travel+ing|nomad.*|usa?|u\.s\.a?\.?|united states.*|america|earth|abroad)$/i.test(String(value ?? '').trim());

// Profiles store these as arrays, but older rows can hold a comma-separated string.
export function toList(value) {
  if (Array.isArray(value)) return value.filter(v => ['string', 'number'].includes(typeof v)).map(v => String(v).trim()).filter(Boolean);
  return (typeof value === 'string' ? value : '').split(',').map(v => v.trim()).filter(Boolean);
}
