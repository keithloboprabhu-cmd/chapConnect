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
const ALIASES = { 'swim and dive': 'swimming and diving', 'theatre arts': 'theatre', 'student government': 'student council' };
export function tagKey(value) {
  const k = String(value || '').toLowerCase().replace(/&/g, 'and').replace(/^(ap|honors|ib|pre-ap)\s+/, '')
    .replace(/\s+/g, ' ').trim();
  return ALIASES[k] || k;
}

// Profiles store these as arrays, but older rows can hold a comma-separated string.
export function toList(value) {
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

// One short line for an alum's card: "Theatre and Robotics. Loved AP Biology."
export function westlakeLine({ activities, classes } = {}) {
  const acts = toList(activities).slice(0, 3);
  const loved = toList(classes).slice(0, 2);
  const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '');
  return [
    acts.length ? `${and(acts)}.` : '',
    loved.length ? `Loved ${and(loved)}.` : '',
  ].filter(Boolean).join(' ');
}
