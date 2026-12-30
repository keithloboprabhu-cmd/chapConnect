import { sameSchool } from './affinityTaxonomy.js';
import { KNOWN } from '../components/hills/trail.js';
import { canMentionActivity, canMentionClass, isPrivate, isPrivateSchool, isVague, tagKey } from './westlakeHighlights.js';

// Who Home introduces you to, and why. An introduction is one person with an
// account, the facts you share, a sentence saying so, and a first message to
// edit. Every fact is on both profiles as typed; nothing is inferred. Shared
// history comes first (the same team, class, employer or college), then the
// same city. The same line of work counts only for the same job title. When
// there's nothing else, "you both went to Westlake" is enough, and is said.
//
// Someone who can't send private messages (see studentPrivacy.js) gets
// `ask: true`: the draft is then a question for the public Ask page, so it
// names nobody and says nothing about who's asking.

const LIMIT = 5;
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n) => WORDS[n] || String(n);
const years = (n) => (n === 1 ? 'a year' : `${count(n)} years`);
// "an engineer", "a UX designer", "an HR manager".
const a = (s) => `${/^(u[xkst]\b|uni|use|eu|one)/i.test(s) ? 'a' : /^([aeiou]|[FHLMNRSX][A-Z]+\b)/.test(s) || /^[AEIOU]/.test(s) ? 'an' : 'a'} ${s}`;
const list = (items) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const same = (x, y) => String(x || '').trim().toLowerCase() === String(y || '').trim().toLowerCase();

const PROPER = /^(key club|model un|national honor society|science olympiad|french|spanish|german|latin|chinese|english)\b/i;
// "Marching band" reads "marching band" mid-sentence; "DECA" and "AP Biology" keep theirs.
const soft = (s) => (/^(AP|IB|Honors)\b/.test(s) ? String(s).trim() : String(s).trim().split(' ').map((w) => (PROPER.test(s) || /[A-Z].*[A-Z]/.test(w) ? w : w.toLowerCase())).join(' '));

/* ------------------------------------------------------------------ Wording */

const PLAYED = /^(badminton|baseball|basketball|field hockey|football|golf|hockey|lacrosse|rugby|soccer|softball|table tennis|tennis|ultimate frisbee|volleyball|water polo)$/;
const VERB = {
  'cross country': 'ran cross country', 'track and field': 'ran track', track: 'ran track',
  'swimming and diving': 'did swimming and diving', newspaper: 'worked on the newspaper', yearbook: 'worked on the yearbook',
  'literary magazine': 'worked on the literary magazine', band: 'were in the band', 'marching band': 'were in the marching band',
  'jazz band': 'were in the jazz band', orchestra: 'were in the orchestra', choir: 'were in choir', 'student council': 'were on student council',
  'color guard': 'were in color guard', 'stage crew': 'were on stage crew', mariachi: 'were in mariachi',
  'dance team': 'were on the dance team', cheer: 'did cheer', robotics: 'were in robotics', deca: 'were in DECA', fbla: 'were in FBLA',
  ffa: 'were in FFA', hosa: 'were in HOSA', 'national honor society': 'were in National Honor Society', 'science olympiad': 'did Science Olympiad',
};
/** "played soccer", for "You both …". */
const did = (activity) => {
  const k = tagKey(activity);
  if (VERB[k]) return VERB[k];
  if (PLAYED.test(k)) return `played ${soft(activity)}`;
  return / (club|team|group|society)$/.test(k) ? `were in ${soft(activity)}` : `did ${soft(activity)}`;
};
const one = (verb) => verb.replace(/^were /, 'was ');

export const schoolName = (s) => KNOWN[String(s).trim()]
  || String(s).trim().replace(/^(Baylor|Brown|Clemson|Columbia|Cornell|Duke|Emory|Harvard|Northwestern|Princeton|Rice|Stanford|Tulane|Vanderbilt|Villanova|Yale|Texas Tech) University$/, '$1');

const cityOf = (loc) => String(loc || '').split(',')[0].trim();
const METRO = { 'San Francisco Bay Area': ['the Bay Area', 'Bay Area'], 'New York City': ['New York', 'New York'], 'Washington, D.C.': ['D.C.', 'D.C.'] };

// A job is only named if it's a plain title for a person ("nurse", "product
// manager"). Fields ("marketing"), and titles everybody has, say nothing.
const VAGUE_JOB = /^(assistant|associate|consultant|coordinator|director|engineer|founder|co-?founder|manager|officer|owner|partner|president|specialist|vice president)$/i;
const PERSON = /(er|or|ist|ian|eer|yst|nurse|attorney|architect|chef|coach|pilot|accountant|consultant|assistant|scientist|surgeon|physician|therapist)$/i;
// "Retired teacher" is true, but it isn't what they both do.
const NOT_A_JOB = /^(retired|former|ex-?|aspiring|future|semi-?retired)\b|\b(seeker|mother|father|parent|carer|caregiver|volunteer|explorer|traveler)$/i;
const realJob = (p) => {
  const s = String(p.primaryCareer || '').trim();
  const ok = s && s.length <= 32 && !isVague(s) && !NOT_A_JOB.test(s) && !isPrivate(s) && !VAGUE_JOB.test(s) && PERSON.test(s) && !same(s, p.company) && !/[,/&()|]| (at|of|for) /i.test(s);
  return ok ? s : '';
};
const plural = (s) => (/(s|x|ch|sh)$/i.test(s) ? `${s}es` : /[^aeiou]y$/i.test(s) ? `${s.slice(0, -1)}ies` : `${s}s`);
const real = (s) => (isVague(s) || isPrivate(s) ? '' : String(s).trim());
// "Bay Area" isn't a town; the metro says it better.
const place = (location) => (isVague(cityOf(location)) || / area$/i.test(cityOf(location)) ? '' : cityOf(location));
export const firstName = (name) => String(name).trim().replace(/^((dr|mr|mrs|ms|mx|prof|professor|coach|rev|sir)\.?\s+)+(?=\S)/i, '').split(/\s+/)[0];
/** The first of your schools that is certainly one of theirs. */
const bothWent = (mine, theirs) => (mine || []).find((s) => !isVague(s) && !isPrivateSchool(s) && (theirs || []).some((t) => sameSchool(s, t)));

/* ------------------------------------------------------------------- Facts */

// What two alumni have in common, strongest first. `you` completes "You both
// …", `also` completes "… and I also …", and `sign` is what goes on the bridge.
function sharedFacts(me, them) {
  const facts = [];
  const gap = me.gradYear && them.gradYear ? Math.abs(me.gradYear - them.gradYear) : null;

  const acts = new Set((them.activities || []).map(tagKey));
  const both = [...new Map((me.activities || []).map((v) => [tagKey(v), v])).values()].filter((v) => acts.has(tagKey(v)) && canMentionActivity(v)).slice(0, 2);
  both.forEach((x, i) => {
    facts.push({ kind: 'activity', value: x, score: gap !== null && gap <= 3 ? 60 : 45, sign: x, you: `${did(x)}${i === both.length - 1 ? ' at Westlake' : ''}`, also: did(x) });
  });
  if (gap === 0) facts.push({ kind: 'class', value: me.gradYear, score: 40, sign: `Class of ${me.gradYear}`, you: `graduated in ${me.gradYear}`, also: `graduated in ${me.gradYear}` });

  const now = real(me.company);
  if (now && same(now, them.company)) facts.push({ kind: 'company', value: now, score: 38, sign: now, you: `work at ${now}`, also: `work at ${now}` });
  else {
    const mine = [me.company, ...(me.pastCompanies || [])].map(real).filter(Boolean);
    const past = mine.find((c) => [them.company, ...(them.pastCompanies || [])].some((t) => same(c, t)));
    if (past) facts.push({ kind: 'worked', value: past, score: 30, sign: past, you: `have worked at ${past}`, also: `have worked at ${past}` });
  }

  const school = bothWent(me.schools, them.schools);
  if (school) {
    const s = schoolName(school);
    facts.push({ kind: 'college', value: s, score: 30, sign: s, you: `went to ${s}`, also: `went to ${s}` });
  }

  const city = place(me.location).replace(/^Washington$/, /d\.?c/i.test(me.location) ? 'D.C.' : 'Washington');
  if (city && same(me.location, them.location)) {
    facts.push({ kind: 'city', value: city, score: city === 'Austin' ? 6 : 26, sign: city, you: `live in ${city}`, also: `live in ${city}` });
  } else if (me.metro && me.metro === them.metro) {
    const [said, sign] = METRO[me.metro] || [me.metro, me.metro];
    facts.push({ kind: 'city', value: said, score: me.metro === 'Austin' ? 5 : 24, sign: `${sign.replace(/ area$/i, '')} area`, you: `live around ${said}`, also: `live around ${said}` });
  }

  const job = realJob(me);
  if (job && same(job, realJob(them))) facts.push({ kind: 'job', value: job, score: 22, sign: plural(job), you: `work as ${plural(soft(job))}`, also: `work as ${a(soft(job))}` });

  if (!facts.length) {
    const classes = new Set((them.classes || []).map(tagKey));
    const x = (me.classes || []).find((v) => classes.has(tagKey(v)) && canMentionClass(v));
    if (x) facts.push({ kind: 'favorite', value: x, score: 4, sign: x, you: `liked ${soft(x)} at Westlake`, also: `liked ${soft(x)}` });
  }
  return facts.sort((p, q) => q.score - p.score);
}

// What an alum has done that a student is thinking about. `they` completes
// "Priya …".
function studentFacts(me, them) {
  const facts = [];
  const school = bothWent(them.schools, me.targetColleges);
  if (school) { const s = schoolName(school); facts.push({ kind: 'college', value: s, score: 40, sign: `${s}, on your list`, they: `went to ${s} (on your list)` }); }
  const acts = new Set((them.activities || []).map(tagKey));
  const x = (me.activities || []).find((v) => acts.has(tagKey(v)) && canMentionActivity(v));
  if (x) facts.push({ kind: 'activity', value: x, score: 35, sign: x, they: `${one(did(x))} at Westlake like you` });
  const major = (them.majors || []).find((m) => (me.targetMajors || []).some((t) => same(t, m)) && real(m));
  if (major) facts.push({ kind: 'major', value: soft(major), score: 30, sign: major, they: `studied ${soft(major)} (on your list)` });
  const job = realJob(them);
  if (job && (me.targetCareers || []).some((t) => same(t, job))) facts.push({ kind: 'job', value: job, score: 28, sign: job, they: `works as ${a(soft(job))} (on your list)` });
  const city = place(them.location);
  if (city && city !== 'Austin' && (me.targetCities || []).some((t) => same(cityOf(t), city))) {
    facts.push({ kind: 'city', value: city, score: 15, sign: `${city}, on your list`, they: `lives in ${city} (on your list)` });
  }
  return facts.sort((p, q) => q.score - p.score);
}

/* ------------------------------------------------------------ The sentence */

const tidy = (s) => s.replace(/\.\.(?=\s|$)/g, '.'); // "… around D.C.."

// "You both played soccer …", but "You were both in robotics …".
const youBoth = (facts) => {
  const said = list(facts.map((f) => f.you)).replace(/^(did|played|were in) (.+?) and \1 /, '$1 $2 and '); // "did film and debate"
  if (facts.length === 1 && said.startsWith('were ')) return tidy(`You were both ${said.slice(5)}.`);
  if (facts.length === 1 && said.startsWith('have ')) return tidy(`You’ve both ${said.slice(5)}.`);
  return tidy(`You both ${said}.`);
};

function whyYouTwo(me, them, facts) {
  const gap = me.gradYear && them.gradYear ? Math.abs(me.gradYear - them.gradYear) : 0;
  if (!facts.length) return gap ? `You both went to Westlake, ${years(gap)} apart.` : 'You both went to Westlake.';
  // Two shared activities get their own sentence, so the list stays easy to read.
  const acts = facts.filter((f) => f.kind === 'activity');
  const rest = facts.filter((f) => f.kind !== 'activity');
  const line = acts.length > 1 && rest.length
    ? `${youBoth(acts)} You also both ${list(rest.map((f) => f.you))}.`
    : youBoth(facts);
  // Only when there's room for it: three sentences push the button off a small phone.
  return gap >= 1 && gap <= 3 && facts.length < 3 ? `${tidy(line)} Your classes were ${years(gap)} apart.` : tidy(line);
}

function whyForStudent(first, facts) {
  if (!facts.length) return `${first} went to Westlake and is open to questions from students.`;
  return tidy(`${first} ${list(facts.slice(0, 2).map((f) => f.they))}.`);
}

/* --------------------------------------------------------------- The draft */

// Ends on something easy to answer from memory, so a reply takes a minute.
function firstMessage(me, them, first, facts) {
  const diff = me.gradYear && them.gradYear ? me.gradYear - them.gradYear : 0;
  const when = !diff ? '' : `, ${years(Math.abs(diff))} ${diff > 0 ? 'after' : 'before'} you`;
  const [top, next] = facts;
  const and = next && ['city', 'college', 'company', 'worked', 'activity'].includes(next.kind) ? `, and I ${`also ${one(next.also)}`.replace(/^also was /, 'was also ')}` : '';
  const say = (start, ask) => tidy(`Hi ${first}, ${start}${and}. ${ask}`);
  switch (top?.kind) {
    case 'activity': return say(`I ${one(top.also)} at Westlake too${when}`, PLAYED.test(tagKey(top.value)) || /cross country|track|swim|team/.test(tagKey(top.value))
      ? 'Who do you still keep up with from the team?' : 'What do you remember most about it?');
    case 'years': return say(`we were at Westlake at the same time, ${years(Math.abs(diff))} apart`, 'Did we have any of the same teachers?');
    case 'class': return say(`we graduated from Westlake together in ${top.value}`, 'Who from our class are you still in touch with?');
    case 'company': return say(`I work at ${top.value} too and didn’t know there was another Chap here`, 'What do you work on?');
    case 'worked': return say(`I’ve worked at ${top.value} too`, 'What did you think of it?');
    case 'college': return say(`I went to ${top.value} after Westlake too`, 'What was the best part of it for you?');
    case 'city': return say(`I went to Westlake too${when}, and I ${top.also}`, top.value === 'Austin'
      ? 'Do you ever get back over to the school?' : 'Is there a place there you’d send another Chap?');
    case 'job': return say(`I went to Westlake too${when}, and I ${top.also}`, 'How did you get into it?');
    case 'favorite': return say(`I ${top.also} at Westlake too${when}`, 'Who did you have for it?');
    default: return `Hi ${first}, I went to Westlake too${when}. What’s something about it you still remember?`;
  }
}

// A question for the Ask page. Everyone can read it, so it stands on its own.
function firstQuestion(them, facts) {
  const [top] = facts;
  switch (top?.kind) {
    case 'college': return `What’s something about ${top.value} you only find out once you’re there?`;
    case 'activity': return `Did ${soft(top.value)} at Westlake help with anything you do now?`;
    case 'major': return `What did you end up doing with a degree in ${top.value}?`;
    case 'job': return `What does a normal week look like as ${a(soft(top.value))}?`;
    case 'city': return `What’s it like living in ${top.value} after college?`;
    case 'company': case 'worked': return `What’s it like working at ${top.value}?`;
    default: return 'What do you wish you’d known in your last year at Westlake?';
  }
}

/* -------------------------------------------------------------- The picking */

// The same pair always gets the same small nudge, so ties are settled
// differently for each member and one person isn't everybody's first pick.
function nudge(x, y) {
  let h = 7;
  for (const ch of `${x}|${y}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 1000) / 200; // 0 to 5
}

/**
 * Up to five people for this member, best first.
 * @param me      extractAlumProfile() of the member, plus targetColleges,
 *                targetMajors and targetCareers for a student
 * @param people  candidates from the matching engine
 * @param written ids already written to
 * @param ask     true if this member asks publicly instead of writing
 * @param student true for a current student
 */
export function pickIntroductions({ me, people = [], written = new Set(), ask = false, student = false, limit = LIMIT }) {
  const pool = people
    .filter((p) => p && p.isRegisteredUser !== false && !p.isStudent && String(p.name || '').trim() && p.name !== 'Alum' && String(p.id) !== String(me.id))
    .filter((p) => !written.has(String(p.id)))
    // Someone asking as a student only meets alumni who said yes to that.
    .filter((p) => !ask || p.contactConsent)
    .map((p) => {
      const facts = (student ? studentFacts(me, p) : sharedFacts(me, p)).slice(0, 3);
      const score = facts.reduce((n, f, i) => n + f.score / (i + 1), 0) + (p.highlight ? 8 : 0) + nudge(me.id, p.id);
      return { person: p, facts, score };
    });

  // Vary the reason from one to the next, so five introductions aren't five
  // people from the same city.
  const picked = [];
  const used = {};
  while (picked.length < limit && pool.length) {
    const worth = (x) => x.score * 0.75 ** (used[`${x.facts[0]?.kind}:${x.facts[0]?.value}`] || 0);
    const best = pool.reduce((b, x) => (worth(x) > worth(b) ? x : b));
    pool.splice(pool.indexOf(best), 1);
    const key = `${best.facts[0]?.kind}:${best.facts[0]?.value}`;
    used[key] = (used[key] || 0) + 1;
    picked.push(best);
  }

  return picked.map(({ person, facts }) => {
    const first = firstName(person.name);
    return {
      id: String(person.id),
      person,
      first,
      signs: facts.length ? facts.map((f) => f.sign) : ['Westlake'],
      why: student ? whyForStudent(first, facts) : whyYouTwo(me, person, facts),
      draft: ask ? firstQuestion(person, facts) : firstMessage(me, person, first, facts),
    };
  });
}

/* --------------------------------------------- What you share, for one person */

// Being there together counts for more than a line of work or a big city.
const YEARS_SCORE = 28;

// The one thing to say on a card, as a sentence.
function cardLine(me, them, fact, first, student) {
  if (student) return tidy(`${first} ${fact.they}.`);
  const gap = Math.abs((me.gradYear || 0) - (them.gradYear || 0));
  if (fact.kind === 'years') return `You were at Westlake at the same time, ${years(gap)} apart.`;
  if (fact.kind === 'class') return `You were both in the class of ${fact.value}.`;
  if (fact.kind === 'activity') {
    const when = !me.gradYear || !them.gradYear ? '' : gap ? `, ${years(gap)} apart` : ', in the same class';
    return youBoth([{ you: `${did(fact.value)} at Westlake${when}` }]);
  }
  return youBoth([fact]);
}

/**
 * What a member shares with everyone in Find, as a Map from id to
 * { line, signs, score, subject, draft }. Cards, their order, the opened
 * profile and the message window all read from this, so they can't disagree.
 * `line` is the most telling thing: a team, class or employer before a city or
 * a job, and something few people share before something half the list does.
 * It's empty when Westlake is all two people have in common.
 */
export function sharedWithEach({ me, people = [], student = false }) {
  const all = people.map((person) => {
    const facts = student ? studentFacts(me, person) : sharedFacts(me, person);
    const gap = me.gradYear && person.gradYear ? Math.abs(me.gradYear - person.gradYear) : 0;
    if (!student && gap >= 1 && gap <= 3) facts.push({ kind: 'years', value: 'years', score: YEARS_SCORE, sign: 'Same years at Westlake' });
    return { person, facts };
  });
  const seen = new Map();
  const key = (f) => `${f.kind}:${f.value}`;
  for (const { facts } of all) for (const f of facts) seen.set(key(f), (seen.get(key(f)) || 0) + 1);
  const worth = (f) => f.score * (1 - 0.4 * (seen.get(key(f)) / all.length));

  return new Map(all.map(({ person, facts }) => {
    const first = firstName(person.name);
    const best = [...facts].sort((x, y) => worth(y) - worth(x));
    return [String(person.id), {
      line: best.length ? cardLine(me, person, best[0], first, student) : '',
      top: best[0]?.kind || '',
      signs: best.length ? best.slice(0, 4).map((f) => f.sign) : ['Westlake'],
      score: best.reduce((n, f, i) => n + worth(f) / (i + 1), 0),
      // Only when the window opens: nobody reads thousands of drafts.
      // It opens on the same fact as the card; "same years" is only worth
      // saying when it leads.
      draft: () => firstMessage(me, person, first, best.filter((f, i) => !i || f.kind !== 'years').slice(0, 3)),
    }];
  }));
}

/** Matches with what you share with each, as `common`. */
export function withShared(matches, me, student) {
  const shared = sharedWithEach({ me: me || {}, people: matches.map((m) => m.candidate), student });
  return matches.map((m) => ({ ...m, common: shared.get(String(m.candidate.id)) }));
}

/* ------------------------------------------------------- Keeping names out */

const fold = (s) => String(s).normalize('NFD').replace(/\p{M}|['’‘`]/gu, '').toLowerCase();
const wordsOf = (s) => fold(s).split(/[^\p{L}]+/u).filter(Boolean);
// Names that are also everyday words only count next to "I'm" and the like, or
// as part of the whole name, so a student called Will can still write "will".
const EVERYDAY = new Set('art an bell best bishop bloom brown case chance chase church cook dawn day do drew faith field fields grace green grant hall hill hope hunter joy king lake lane law long love major mark may miles more my page park parks penny price rain rich rose sage see sky so stone summer sun sung sunny they to too west white will wills wood woods you young'.split(' '));

/**
 * Whether a public question would give away who's asking: their name, an email
 * address, a link, a username or a phone number. It catches the ordinary ways,
 * not every way. Words already in our own `draft` ("Westlake", "Rice") are fine.
 */
export function revealsAsker(text, name = '', draft = '') {
  const t = fold(text);
  const words = wordsOf(text);
  const said = new Set(words);
  const ours = new Set(wordsOf(draft));
  const parts = [...new Set(wordsOf(name).filter((w) => w.length > 1))];
  const whole = wordsOf(name).join(' ');
  const after = new RegExp(`(\\bim|\\bi am|name is|names|its|this is|call me|from|love|thanks|sincerely|[-–])[\\s,]+(${parts.join('|') || '(?!)'})\\b\\W*($|[.,!?]|and\\b|a\\b|class\\b|${parts.join('|') || '(?!)'})`);
  const named = parts.some((w) => said.has(w) && !EVERYDAY.has(w) && !ours.has(w))
    || (parts.length > 1 && (` ${words.join(' ')} `.includes(` ${whole} `) || words.some((w) => w.includes(whole.replace(/ /g, '')))))
    || words.some((w) => parts.some((q) => q.length > 3 && !EVERYDAY.has(q) && !ours.has(w) && w !== q && w.startsWith(q) && parts.some((o) => o !== q && w.slice(q.length).startsWith(o[0]) && w.length <= q.length + o.length)))
    || after.test(t);
  const digits = t.replace(/\b(19|20)\d\d\s?[-–]\s?(19|20)?\d\d\b/g, ''); // school years such as 2026-2027 are fine
  return named || /@\w|https?:|www\.|\w\.(com|net|org|edu|gg)\b/.test(t) || /(\d(\)\s?|\s?\(|\s[-–]\s|[\s.\-–])?){7}/.test(digits);
}
