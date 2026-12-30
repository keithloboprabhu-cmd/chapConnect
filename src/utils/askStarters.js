import { canonicalSchool } from './affinityTaxonomy';
import { detectField } from './alumniMatchingEngine';
import { INDUSTRIES } from './smartSearch';
import { canMentionActivity, canMentionClass, tagKey, toList } from './westlakeHighlights';

// Ready-made questions for the Ask box, written from the asker's own profile:
// their teams, clubs and classes, their class year, job, college, major and
// plans. Colleges and cities where an alum here can answer come first.

const KEEP_CAPS = /^(key club|model un|national honor society|science olympiad|french|spanish|german|latin|chinese|english)$/i;
const soft = (s) => (KEEP_CAPS.test(s) || /^[A-Z]{2,}$/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const lower = (s) => String(s).split(' ').map(w => (/^[A-Z]{2,}/.test(w) ? w : w.toLowerCase())).join(' ');
const a = (s) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
const cityOf = (loc) => String(loc || '').split(',')[0].trim();
// Self-employed and the like don't read as a place you'd ask about.
const REAL_COMPANY = (c) => c && !/^self/i.test(c);

/** One from each list in turn, so the first few are about different things. */
const deal = (...lists) => {
  const out = [];
  for (let i = 0; lists.some(l => l[i]); i++) lists.forEach(l => l[i] && out.push(l[i]));
  return [...new Set(out)];
};

// Students type a job ("lawyer") or a field ("medicine").
const asJob = (s) => (/(er|or|ist|ian|ect|ant|nurse|chef|pilot|vet)$/.test(s) ? `for ${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}` : `in ${s}`);

export function starterQuestions(profile = {}, isStudent, candidates = [], mode = 'advice') {
  let meta = {};
  try { meta = JSON.parse(profile.post_grad_program || '{}') || {}; } catch { /* plain text */ }
  const alums = candidates.filter(c => !c.isStudent && c.isRegisteredUser !== false);
  const year = parseInt(profile.grad_year, 10) || null;

  // Your teams, clubs and classes, the ones other Chaps here share first.
  const sharedFirst = (mine, key, mention) => {
    const n = (v) => alums.filter(c => (c[key] || []).some(x => tagKey(x) === tagKey(v))).length;
    return toList(mine).filter(mention).sort((x, y) => n(y) - n(x)).map(soft);
  };
  const acts = sharedFirst(profile.high_school_activities, 'activities', canMentionActivity);
  const classes = sharedFirst(profile.favorite_classes, 'classes', canMentionClass).map(c => c.replace(/^(ap|honors)\s/i, (m) => m.toUpperCase().replace('HONORS', 'honors')));

  if (mode === 'westlake') {
    return isStudent
      ? deal(
        acts.map(x => `What was ${x} like when you were at Westlake?`),
        classes.map(x => `What do you remember about ${x} at Westlake?`),
        ['What did everyone do after football games?', "What would you do again if you were back at Westlake?", 'Which Westlake tradition do you miss?'],
      )
      : deal(
        acts.map(x => `What's your best ${x} memory from Westlake?`),
        year ? [`What did everyone do on Friday nights around ${year}?`, `Where did you go for lunch around ${year}?`, `What song takes you back to ${year}?`] : ['What did everyone do on Friday nights?'],
        [...classes.map(x => `What do you remember about ${x} at Westlake?`), 'What do you miss most about Westlake?'],
      );
  }

  const field = meta.industry in INDUSTRIES ? meta.industry : detectField([profile.career, profile.company].join(' '));
  const fieldName = field && INDUSTRIES[field] ? INDUSTRIES[field].toLowerCase() : '';

  if (mode === 'students') {
    const colleges = toList(profile.target_colleges);
    return isStudent
      ? deal(
        acts.map(x => `How do you fit ${x} around homework?`),
        colleges.map(x => `Is anyone else applying to ${x}?`),
        ["What's the best class you've taken at Westlake?", 'What do you do to unwind during exams?'],
      )
      : deal(
        acts.map(x => `What's ${x} like at Westlake now?`),
        [fieldName && `What would you ask someone who works in ${fieldName}?`, profile.college && `Is anyone thinking about ${profile.college}?`].filter(Boolean),
        [year && `What's changed at Westlake since ${year}?`, ...classes.map(x => `What's ${x} class like at Westlake now?`), 'Where does everyone go for lunch now?'].filter(Boolean),
      );
  }

  if (isStudent) {
    const went = new Set(alums.flatMap(c => (c.schools || []).map(canonicalSchool)));
    const cities = new Set(alums.map(c => cityOf(c.location).toLowerCase()));
    const fitsFirst = (items, fits) => [...items.filter(fits), ...items.filter(x => !fits(x))];
    const target = fitsFirst(toList(profile.target_colleges), s => went.has(canonicalSchool(s)));
    const majors = toList(profile.target_majors).map(lower);
    const jobs = toList(profile.target_careers).map(lower);
    return deal(
      target.map(s => `What's ${s} really like?`),
      jobs.map(s => `What does a normal week look like ${asJob(s)}?`),
      majors.map(s => `What can you do with a degree in ${s}?`),
      fitsFirst(toList(meta.targetCities).map(cityOf), s => cities.has(s.toLowerCase())).map(s => `What's it like living in ${s} after college?`),
      acts.map(x => `Did anyone keep up ${x} in college?`),
      ['How did you land your first internship?', 'How did you pick your college?'],
    );
  }

  // Alumni: people in the same line of work, then what others have been through.
  const role = lower(profile.career || '');
  const peers = field ? alums.filter(c => c.industry === field) : [];
  const company = String(profile.company || '').trim();
  const myCity = cityOf(profile.location).toLowerCase();
  const rivals = [...new Set(peers.map(c => c.company))].filter(c => REAL_COMPANY(c) && c.toLowerCase() !== company.toLowerCase());
  const elsewhere = [...new Set(peers.map(c => cityOf(c.location)))].filter(c => c && c.toLowerCase() !== myCity);
  const studied = !(meta.education || []).length && profile.major ? lower(toList(profile.major)[0]) : '';
  const out = year ? new Date().getFullYear() - year : 0;
  return deal(
    rivals.map(c => (REAL_COMPANY(company) ? `How does working at ${c} compare with ${company}?` : `What's it like working at ${c}?`)),
    role ? [`What did you do after being ${a(role)}?`] : [],
    fieldName ? elsewhere.map(c => `Is ${c} a good place to work in ${fieldName}?`) : [],
    studied ? [`Was grad school worth it after studying ${studied}?`] : [],
    [out && out < 10 ? 'What do you wish you had done differently in your first job?' : 'How did you know it was time to change jobs?',
      out > 20 ? 'Has anyone started something completely new later on?' : 'How did you find a mentor at work?'],
  );
}
