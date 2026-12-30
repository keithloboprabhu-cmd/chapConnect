import { supabase, usingSupabase } from './supabaseClient.js';
import { canonicalSchool } from './affinityTaxonomy.js';
import { detectField } from './alumniMatchingEngine.js';
import { INDUSTRIES, parseSmartQuery } from './smartSearch.js';
import { ACTIVITY_GROUPS, CLASS_GROUPS, tagKey, toList } from './westlakeHighlights.js';

// Ask a Chap: someone asks a question, it is routed to a handful of Chaps
// whose profiles fit, and answers come back through the app. Askers are shown
// as "Class of 2027 student" unless they choose to give their name (members
// under 18 can't). Contact details are shared only when both
// sides say yes for that particular answer.
//
// A question has one of three audiences (tags.audience):
//   none        advice from alumni
//   'westlake'  memories, routed by shared teams, classes and class years
//   'students'  for people at Westlake now. Not sent to anyone in particular:
//               every student sees them, they are always public, and an answer
//               shows the student's class year, not their name, and never
//               offers to connect. No private line to a minor, and no way to
//               pick one out.
//
// Persists to the `chap_questions` table (see supabase/alumni_platform.sql)
// and falls back to localStorage when Supabase is unavailable.

const K = 'cc_chap_questions_v1';
// Routing. A question goes to a few alumni at first, and to a couple more if
// nobody has answered in three days. Nobody is asked about more than CAP_OPEN
// questions at once or CAP_WEEK in a week, so the most obvious alum for every
// question isn't the one who gets every question. See pickRecipients.
const ROUTE_TO = 3;
const WAVE_2 = 2;
const ESCALATE_AFTER_H = 72;
const CAP_OPEN = 2;
const CAP_WEEK = 3;
const DAY = 24 * 3600 * 1000;
let _qs = [];
let _mode = 'local';
let _loaded = false;

const lread = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
const lwrite = (v) => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* ignore */ } };
const genId = () => (crypto?.randomUUID ? crypto.randomUUID() : `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`);

const fromRow = (r) => ({
  id: r.id, askerId: r.asker_id, askerLabel: r.asker_label, askerEmail: r.asker_email,
  question: r.question, tags: r.tags || {}, routedTo: r.routed_to || [], answers: r.answers || [],
  connectWith: r.connect_with || [], createdAt: r.created_at,
});
const toRow = (q) => ({
  id: q.id, asker_id: q.askerId, asker_label: q.askerLabel, asker_email: q.askerEmail,
  question: q.question, tags: q.tags, routed_to: q.routedTo, answers: q.answers,
  connect_with: q.connectWith, created_at: q.createdAt,
});

export async function initAskChap() {
  if (_loaded) return _mode;
  _loaded = true;
  if (!usingSupabase) {
    _qs = lread();
    _mode = 'local';
    return _mode;
  }
  // visible_questions() hides who asked from everyone but the asker. Before
  // security_1_functions.sql has run, fall back to reading the table.
  _mode = 'supabase';
  let { data, error } = await supabase.rpc('visible_questions');
  if (error) {
    ({ data, error } = await supabase.from('chap_questions').select('*').order('created_at', { ascending: false }));
  }
  if (error) {
    // Don't quietly switch to this browser's copy: that would hide the failure.
    console.error('[ask] could not load questions', error.message);
    _qs = [];
  } else {
    _qs = (data || []).map(fromRow);
  }
  return _mode;
}

// Offline, the whole question is saved in this browser. With the database,
// a new question is inserted as the asker, and every later change goes through
// a server function (answer_question, pass_question, ...) that checks who is
// making it, so nobody can rewrite someone else's answer. Failures are thrown,
// not quietly saved to this browser instead.
const keep = (q) => { _qs = [q, ..._qs.filter(x => x.id !== q.id)]; return q; };

async function persist(q) {
  keep(q);
  if (_mode !== 'supabase') { lwrite(_qs); return q; }
  const { error } = await supabase.from('chap_questions').insert([{ ...toRow(q), asker_email: null }]);
  if (error) {
    _qs = _qs.filter(x => x.id !== q.id);
    throw new Error(`Couldn't send your question: ${error.message}`);
  }
  return q;
}

async function server(fn, args) {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return keep(fromRow(data));
}

// Question tags. Besides the routing hints (college, field, company, city),
// tags carry a few bookkeeping fields so the table schema can stay as it is:
//   topic   one of TOPICS, for browsing
//   public  false when the asker keeps the answers private (default: shared)
//   why     { [alumId]: [{ k, v }] }, why each Chap was picked
//   passed  alum ids who passed it on, so it is never routed back to them
//   anonymous  false when the asker chose to show their name
//   audience  'westlake' or 'students' (see the top of the file)
export const TOPICS = [
  { id: 'westlake', label: 'Memories' },
  { id: 'students', label: 'Westlake now' },
  { id: 'college', label: 'College' },
  { id: 'major', label: 'Majors' },
  { id: 'internship', label: 'Internships' },
  { id: 'field', label: 'Jobs' },
  { id: 'city', label: 'Cities' },
  { id: 'switch', label: 'New careers' },
];

const TOPIC_WORDS = [
  ['city', /\b(mov(e|ing) to|relocat|apartment|neighborhood|live in|living in)/],
  ['switch', /\b(switch(ing)? (careers?|fields?|into)|career change|change careers|pivot)/],
  ['internship', /\b(intern|first job|résumé|resume|recruit|job offer|interview)/],
  ['major', /\b(major|minor|double major|degree in)/],
  ['college', /\b(apply|applying|application|admission|essay|accepted|campus|transfer|scholarship)/],
];
/** A best guess at a question's topic, used when the asker didn't pick one. */
export const guessTopic = (text = '') => {
  const t = String(text).toLowerCase();
  return (TOPIC_WORDS.find(([, re]) => re.test(t)) || ['field'])[0];
};

/** College, field, company and place picked out of the question's own words. */
export function detectTags(question, candidates = []) {
  if (String(question).trim().length < 6) return {};
  const { filters, chips } = parseSmartQuery(question, candidates);
  const label = (key) => chips.find(c => c.key === key)?.label;
  const out = {};
  if (filters.college) out.college = label('college');
  if (filters.industry) out.field = filters.industry;
  if (filters.company) out.company = filters.company;
  if (filters.metro || filters.location) out.city = filters.metro || filters.location;
  return out;
}

const placeOf = (text, candidates) => {
  if (!text) return null;
  const { filters } = parseSmartQuery(text, candidates);
  if (filters.metro) return { metro: filters.metro };
  if (filters.location) return { location: filters.location };
  return { raw: String(text).toLowerCase().split(',')[0].trim() };
};

// Westlake teams, clubs and classes named in a question, longest first so
// "marching band" wins over "band".
const named = (groups) => {
  const items = [...new Set(groups.flatMap(g => g.items))].sort((a, b) => b.length - a.length);
  return (text) => items.find(i => new RegExp(`(^|[^a-z])${i.toLowerCase()}([^a-z]|$)`).test(String(text).toLowerCase())) || '';
};
const activityIn = named(ACTIVITY_GROUPS);
const classIn = named(CLASS_GROUPS);
const hasTag = (list, v) => !!v && (list || []).some(x => tagKey(x) === tagKey(v));

/**
 * Score people for a Westlake question: the team, club or class it names, then
 * how close they were to the asker's years, then teams they share with them.
 */
function rankWestlake(question, asker, people) {
  const did = activityIn(question);
  const took = classIn(question);
  return people.map(c => {
    let s = 0;
    const reasons = [];
    if (hasTag(c.activities, did)) { s += 5; reasons.push({ k: 'activity', v: did }); }
    if (hasTag(c.classes, took)) { s += 4; reasons.push({ k: 'class', v: took }); }
    const shared = (asker.activities || []).find(x => x !== did && hasTag(c.activities, x));
    if (shared) { s += 1; if (!reasons.length) reasons.push({ k: 'activity', v: shared }); }
    const gap = asker.year && !asker.isStudent ? Math.abs((c.gradYear || 0) - asker.year) : 99;
    if (gap <= 6) { s += gap <= 1 ? 3 : gap <= 3 ? 2 : 1; if (!reasons.length) reasons.push({ k: 'year', v: c.gradYear }); }
    return { id: String(c.id), c, s, reasons };
  }).sort((a, b) => b.s - a.s);
}

/**
 * Score alumni against a question's tags and words. A named college or
 * company counts a little more than a field or city, since it's the most
 * specific thing an asker can say. Returns every alum with a
 * score and the reasons behind it ({ k: 'college' | 'field' | 'company' |
 * 'city' | 'major' | 'role' | 'open', v }), best first.
 */
export function rankAlumni({ question = '', tags = {} }, candidates = [], asker = {}) {
  const passed = new Set((tags.passed || []).map(String));
  // Only people with an account can see a question: the imported alumni list
  // (isRegisteredUser false) is for browsing.
  const people = candidates.filter(c => c.isRegisteredUser !== false && !passed.has(String(c.id)) && !c.isStudent);
  if (tags.audience) return rankWestlake(question, asker, people);
  const college = canonicalSchool(tags.college || '');
  const field = tags.field || detectField(question);
  const company = String(tags.company || '').toLowerCase().trim();
  const place = placeOf(tags.city, candidates);
  const qLow = String(question).toLowerCase();
  const words = qLow.split(/[^a-z]+/).filter(w => w.length > 4);
  const did = activityIn(question);

  return people.map(c => {
    let s = 0;
    const reasons = [];
    const school = college && (c.schools || []).find(x => canonicalSchool(x) === college);
    if (school) { s += 4; reasons.push({ k: 'college', v: school }); }
    if (field && c.industry === field) { s += 3; reasons.push({ k: 'field', v: INDUSTRIES[field] || field }); }
    const pastCo = company && [c.company, ...(c.pastCompanies || [])].find(x => String(x || '').toLowerCase() === company);
    if (pastCo) { s += 4; reasons.push({ k: 'company', v: pastCo, past: pastCo !== c.company }); }
    // A company named in the question itself counts too ("a job at Google").
    else if (!company && c.company && c.company.length > 2 && qLow.includes(c.company.toLowerCase())) { s += 2; reasons.push({ k: 'company', v: c.company }); }
    if (place && ((place.metro && c.metro === place.metro) || (place.location && c.location === place.location)
      || (place.raw && String(c.location || '').toLowerCase().includes(place.raw)))) {
      s += 3; reasons.push({ k: 'city', v: c.location });
    }
    const major = String(c.primaryMajor || '').toLowerCase();
    const job = String(c.primaryCareer || '').toLowerCase();
    if (words.some(w => major.includes(w))) { s += 1; reasons.push({ k: 'major', v: c.primaryMajor }); }
    else if (words.some(w => job.includes(w))) { s += 1; reasons.push({ k: 'role', v: c.primaryCareer }); }
    if (hasTag(c.activities, did)) { s += 2; reasons.push({ k: 'activity', v: did }); }
    if (c.openTo?.includes('career')) { s += 1; if (!reasons.length) reasons.push({ k: 'open' }); }
    return { id: String(c.id), c, s, reasons };
  }).sort((a, b) => b.s - a.s);
}

/**
 * How much each alum is already being asked, and how they've responded, read
 * from the questions on file: open = routed to them and still unanswered by
 * them; week = routed to them in the last 7 days; answered / routed / passed /
 * helpful over all time.
 */
function workload(now = Date.now()) {
  const load = new Map();
  const get = (id) => {
    if (!load.has(id)) load.set(id, { open: 0, week: 0, routed: 0, answered: 0, passed: 0, helpful: 0 });
    return load.get(id);
  };
  for (const q of _qs) {
    const answeredBy = new Set(q.answers.map(a => String(a.alumId)));
    const recent = now - new Date(q.createdAt).getTime() < 7 * DAY;
    for (const id of q.routedTo.map(String)) {
      const w = get(id);
      w.routed += 1;
      if (recent) w.week += 1;
      if (!answeredBy.has(id)) w.open += 1;
    }
    for (const a of q.answers) {
      const w = get(String(a.alumId));
      w.answered += 1;
      if (a.helpful) w.helpful += 1;
    }
    for (const id of (q.tags?.passed || []).map(String)) get(id).passed += 1;
  }
  return load;
}

/**
 * The best few alumni for a question, picked with some care:
 *  1. Relevance first (rankAlumni): the same college, company, field or city.
 *     With no real match, alumni who said they're open to questions.
 *  2. Workload: anyone at CAP_OPEN unanswered questions, or asked CAP_WEEK
 *     times this week, is skipped (the caps loosen only if too few are left),
 *     and everyone else is discounted by how much they're already holding.
 *  3. Track record, gently: answering and being marked helpful nudge someone
 *     up, passing nudges them down. Counts are smoothed so one answer doesn't
 *     make anyone the default, and a newcomer starts in the middle.
 *  4. Willingness: alumni who said yes to students reaching out, or who are
 *     open to career or college questions, count a little more.
 *  5. Spread: after each pick, others who match for the same reason (same
 *     company, same college) count less, so the asker hears different paths.
 * Returns [{ id, c, s, reasons }] like rankAlumni, in pick order.
 */
export function pickRecipients(q, candidates, { count = ROUTE_TO, exclude = [], now = Date.now(), asker } = {}) {
  if (q.tags?.audience === 'students') return []; // open to every student instead
  const skip = new Set(exclude.map(String));
  const ranked = rankAlumni(q, candidates, asker).filter(x => !skip.has(x.id));
  const hits = ranked.filter(x => x.s > 0);
  const pool = hits.length >= count ? hits : [...hits, ...ranked.filter(x => x.s === 0 && (q.tags?.audience || x.c.contactConsent || x.c.openTo?.length))];
  const load = workload(now);
  const topic = q.tags?.topic || guessTopic(q.question);

  const weigh = (x, capOpen, capWeek) => {
    const w = load.get(x.id) || { open: 0, week: 0, routed: 0, answered: 0, passed: 0, helpful: 0 };
    if (w.open >= capOpen || w.week >= capWeek) return null;
    const fatigue = 1 / (1 + 0.6 * w.open + 0.3 * w.week);
    const rate = (w.answered + 1) / (w.routed + 2); // 0.5 for someone new
    const record = 0.6 + 0.8 * rate + Math.min(0.3, 0.1 * w.helpful) - Math.min(0.3, 0.1 * w.passed);
    const open = x.c.openTo || [];
    const willing = (x.c.contactConsent ? 0.5 : 0) + (open.includes('career') || (topic === 'college' && open.includes('college')) ? 0.5 : 0);
    return { ...x, w: (Math.max(x.s, 0.5) + willing) * fatigue * record };
  };

  // Loosen the caps step by step only when too few alumni are left.
  let weighed = [];
  for (const [capOpen, capWeek] of [[CAP_OPEN, CAP_WEEK], [CAP_OPEN + 1, CAP_WEEK + 2], [Infinity, Infinity]]) {
    weighed = pool.map(x => weigh(x, capOpen, capWeek)).filter(Boolean);
    if (weighed.length >= count) break;
  }

  const picked = [];
  const seen = new Map(); // reason value -> times already covered
  while (picked.length < count && weighed.length) {
    let best = -1;
    let bestW = -Infinity;
    weighed.forEach((x, i) => {
      const overlap = x.reasons.reduce((n, r) => n + (seen.get(`${r.k}:${r.v}`) || 0), 0);
      const w = x.w * Math.pow(0.7, overlap);
      if (w > bestW) { bestW = w; best = i; }
    });
    const [x] = weighed.splice(best, 1);
    picked.push(x);
    for (const r of x.reasons) if (r.k === 'company' || r.k === 'college') seen.set(`${r.k}:${r.v}`, (seen.get(`${r.k}:${r.v}`) || 0) + 1);
  }
  return picked;
}

/** What Westlake questions are matched on: the asker's years, teams and classes. */
export const askerTraits = (profile = {}, isStudent = false) => ({
  isStudent, year: parseInt(profile.grad_year, 10) || null, activities: toList(profile.high_school_activities),
});

/** Whether someone may put their name on a question: not if they're under 18. */
export function canShowName(profile = {}, isStudent = false) {
  if (!String(profile?.name || '').trim()) return false;
  let meta = {};
  try { meta = JSON.parse(profile.post_grad_program || '{}') || {}; } catch { /* plain text */ }
  // Older student profiles have no age on them; treat those as under 18.
  return meta.ageBand ? meta.ageBand === '18+' : !isStudent;
}

/** How an asker is shown: "Class of 2016 grad", or "Alex Rivera, Class of 2016 grad". */
export function askerLabel(profile = {}, isStudent = false, named = false) {
  const y = parseInt(profile?.grad_year, 10);
  const who = `${y ? `Class of ${y}` : 'Westlake'} ${isStudent && !(profile?.flow_type && profile.flow_type !== 'student') ? 'student' : 'grad'}`;
  return named ? `${String(profile.name).trim()}, ${who}` : who;
}

export async function askQuestion({ asker, question, tags = {}, candidates, isStudent = true, share = true, named = false }) {
  const showName = named && canShowName(asker, isStudent);
  const clean = Object.fromEntries(Object.entries(tags).filter(([, v]) => v));
  const picked = pickRecipients({ question, tags: clean }, candidates, { asker: askerTraits(asker, isStudent) });
  const q = {
    id: genId(),
    askerId: asker.user_id || asker.id,
    askerLabel: askerLabel(asker, isStudent, showName), // the server writes its own
    askerEmail: _mode === 'supabase' ? '' : asker.email || '',
    question: question.trim(),
    tags: {
      ...clean,
      topic: clean.audience || guessTopic(question),
      public: clean.audience === 'students' || !!share,
      anonymous: !showName,
      why: Object.fromEntries(picked.map(x => [x.id, x.reasons])),
    },
    routedTo: picked.map(x => x.id),
    answers: [],
    connectWith: [],
    createdAt: new Date().toISOString(),
  };
  await persist(q);
  if (_mode !== 'supabase') queueEmails(q, picked.map(x => x.c)); // the server queues its own
  return q;
}

/**
 * A second wave: questions nobody has answered after ESCALATE_AFTER_H hours
 * go to WAVE_2 more alumni (once), picked the same careful way. Run when the
 * board loads; returns how many questions were widened.
 */
export async function widenQuietQuestions(candidates, now = Date.now()) {
  let n = 0;
  for (const q of [..._qs]) {
    if (q.answers.length || q.tags?.wave >= 2 || q.tags?.audience === 'students') continue;
    if (now - new Date(q.createdAt).getTime() < ESCALATE_AFTER_H * 3600 * 1000) continue;
    const more = pickRecipients(q, candidates, { count: WAVE_2, exclude: [...q.routedTo, ...(q.tags?.passed || []), q.askerId], now });
    if (!more.length) continue;
    if (_mode === 'supabase') {
      try {
        await server('widen_question', { p_id: q.id, p_more: more.map(x => x.id), p_why: Object.fromEntries(more.map(x => [x.id, x.reasons])) });
        n += 1;
      } catch (e) { console.warn('[ask] widen failed', e.message); }
      continue;
    }
    const updated = {
      ...q,
      routedTo: [...q.routedTo, ...more.map(x => x.id)],
      tags: { ...q.tags, wave: 2, why: { ...(q.tags?.why || {}), ...Object.fromEntries(more.map(x => [x.id, x.reasons])) } },
    };
    await persist(updated);
    queueEmails(updated, more.map(x => x.c));
    n += 1;
  }
  return n;
}

/* --------------------------------------------------------------- Emails */

// Emails to the alumni a question is routed to. Only alumni who said yes to
// students reaching out, and who have an email on file, are emailed; the rest
// see the question in the app only. One alum gets at most one email a day: a
// second question within 24 hours is added to the email still waiting to go.
// The email doesn't name the asker.
//
// This copy runs offline only, queueing in localStorage. With the database,
// the server queues emails itself (enqueue_question_emails in
// supabase/security_1_functions.sql), because the app never sees alumni's
// email addresses. Sending needs a server-side job with an email provider.
const OUTBOX = 'cc_email_outbox_v1';
const oread = () => { try { return JSON.parse(localStorage.getItem(OUTBOX)) || []; } catch { return []; } };
const owrite = (v) => { try { localStorage.setItem(OUTBOX, JSON.stringify(v)); } catch { /* ignore */ } };

function emailBody(items) {
  const lines = items.map(({ question, why }) => `“${question}”${why ? `\n(${why})` : ''}`);
  return [
    items.length === 1 ? 'A Westlake Chap asked a question you might be able to help with:' : 'A few Westlake Chaps asked questions you might be able to help with:',
    '',
    ...lines.flatMap(l => [l, '']),
    'Answer in ChapConnect, or pass it to another Chap if it isn\'t for you. A few sentences is plenty.',
    `${typeof window !== 'undefined' ? window.location.origin : 'https://chapconnect.app'}/dashboard?tab=ask`,
    '',
    `You get at most one of these emails a day and ${CAP_WEEK} questions a week. You can turn them off by unticking “I'm open to students reaching out” on your profile.`,
  ].join('\n');
}

const whyLine = (reasons = []) => {
  const r = reasons.find(x => ['college', 'company', 'field', 'city'].includes(x.k));
  if (!r) return '';
  return r.k === 'college' ? `You went to ${r.v}` : r.k === 'company' ? `You ${r.past ? 'worked' : 'work'} at ${r.v}` : r.k === 'field' ? `You work in ${String(r.v).toLowerCase()}` : `You live in ${r.v}`;
};

async function queueEmails(q, alumni) {
  const now = Date.now();
  const box = oread();
  const fresh = [];
  for (const c of alumni) {
    if (!c?.contactConsent || !c.email || !/@/.test(c.email)) continue;
    const item = { questionId: q.id, question: q.question, why: whyLine(q.tags?.why?.[String(c.id)]) };
    const pending = box.find(e => e.to === c.email && !e.sentAt && now - new Date(e.createdAt).getTime() < DAY);
    if (pending) {
      if (!pending.items.some(i => i.questionId === q.id)) pending.items.push(item);
      pending.subject = `${pending.items.length} questions from Westlake Chaps`;
      pending.body = emailBody(pending.items);
      fresh.push(pending);
    } else {
      const e = {
        id: genId(), to: c.email, alumId: String(c.id), createdAt: new Date(now).toISOString(), sentAt: null,
        subject: 'A Westlake Chap has a question for you', items: [item], body: emailBody([item]),
      };
      box.push(e);
      fresh.push(e);
    }
  }
  if (!fresh.length) return;
  owrite(box);
}

/** Emails queued in this browser (offline mode), newest first. For the admin view and tests. */
export const queuedEmails = () => oread().slice().reverse();


/**
 * An alum passes a question on: they leave its list and the next best Chap
 * who hasn't seen it takes their place.
 */
export async function passQuestion(id, alumId, candidates = []) {
  const q = _qs.find(x => x.id === id);
  if (!q) return null;
  const me = String(alumId);
  const passed = [...new Set([...(q.tags?.passed || []), me])];
  const routed = q.routedTo.filter(x => x !== me);
  const answered = new Set(q.answers.map(a => a.alumId));
  const [next] = pickRecipients({ question: q.question, tags: { ...q.tags, passed } }, candidates,
    { count: 1, exclude: [...routed, ...answered, String(q.askerId)] });
  const why = { ...(q.tags?.why || {}) };
  delete why[me];
  if (next) why[next.id] = next.reasons;
  if (_mode === 'supabase') {
    return server('pass_question', { p_id: id, p_next: next?.id || null, p_why: next?.reasons || [] });
  }
  const updated = { ...q, routedTo: next ? [...routed, next.id] : routed, tags: { ...q.tags, passed, why } };
  await persist(updated);
  if (next) queueEmails(updated, [next.c]);
  return updated;
}

/** The asker marks one answer as helpful, or takes that back. */
export async function markHelpful(id, alumId) {
  const q = _qs.find(x => x.id === id);
  if (!q) return null;
  if (_mode === 'supabase') return server('mark_helpful', { p_id: id, p_alum: String(alumId) });
  const next = { ...q, answers: q.answers.map(a => (a.alumId === String(alumId) ? { ...a, helpful: !a.helpful } : a)) };
  await persist(next);
  return next;
}

/** How a student, or a new graduate under 18, is shown when they answer: never by name. */
export const studentLabel = (year, grad = false) => `${year ? `Class of ${year}` : 'Westlake'} ${grad ? 'grad' : 'student'}`;

export async function answerQuestion(id, { alum, text, openToConnect, isStudent = false, sample = null }) {
  // Development only: answering an example keeps a copy with your answer.
  const q = _qs.find(x => x.id === id) || (_mode === 'local' ? sample : null);
  if (!q) return null;
  // The server builds the answer from the answerer's own profile.
  if (_mode === 'supabase') return server('answer_question', { p_id: id, p_text: text, p_open: !!openToConnect });
  const answer = {
    alumId: String(alum.id),
    ...(isStudent
      ? { student: true, alumName: studentLabel(alum.gradYear, alum.isGrad), openToConnect: false }
      : {
        alumName: alum.name,
        alumRole: [alum.primaryCareer, alum.company].filter(Boolean).join(' at '),
        alumContact: alum.contact || '', // offline only; the server version never stores it
        alumAvatar: alum.avatar || '',
        openToConnect: !!openToConnect,
      }),
    alumClass: alum.gradYear || null,
    text: text.trim(),
    at: new Date().toISOString(),
  };
  const next = { ...q, answers: [...q.answers.filter(a => a.alumId !== answer.alumId), answer] };
  await persist(next);
  return next;
}

/** The student says yes to connecting with the alum behind one answer. */
export async function acceptConnect(id, alumId) {
  const q = _qs.find(x => x.id === id);
  if (!q) return null;
  if (_mode === 'supabase') return server('accept_connect', { p_id: id, p_alum: String(alumId) });
  const next = { ...q, connectWith: [...new Set([...q.connectWith, String(alumId)])] };
  await persist(next);
  return next;
}

export const isConnected = (q, answer) => answer.openToConnect && q.connectWith.includes(answer.alumId);
export const questionsAskedBy = (userId) => _qs.filter(q => q.askerId === userId);
export const questionsFor = (alumIds) => {
  const ids = new Set(alumIds.filter(Boolean).map(String));
  return _qs.filter(q => q.routedTo.some(id => ids.has(id)));
};
/**
 * Questions waiting for a student: ones for current students that still have
 * few answers, starting with those about something they do.
 */
export function openToStudents(userId, myId, activities = []) {
  const about = (q) => (hasTag(activities, activityIn(q.question)) ? 1 : 0);
  return _qs
    .filter(q => q.tags?.audience === 'students' && q.askerId !== userId && q.answers.length < 3 && !q.answers.some(a => a.alumId === String(myId)))
    .sort((a, b) => about(b) - about(a) || String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, 5);
}
export const storeMode = () => _mode;

/** Every question the asker chose to share, answered or not: the board. */
export const publicQuestions = () => _qs.filter(q => q.tags?.public !== false);

const wordsOf = (text) => String(text).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2).map(w => w.replace(/s$/, ''));

/**
 * Questions about the same thing as `text`, best match first. A word in the
 * question counts double a word in an answer. One distinctive word ("Denver")
 * is enough on its own; a longer text needs more than one stray match.
 */
export function searchQuestions(text, pool) {
  const words = new Set(wordsOf(text).filter(w => !COMMON.has(w)));
  if (!words.size) return [];
  return pool
    .map(q => {
      const asked = new Set(wordsOf(q.question));
      const said = new Set(q.answers.flatMap(a => wordsOf(`${a.text} ${a.alumRole || ''}`)));
      let n = 0;
      words.forEach(w => { n += asked.has(w) ? 2 : said.has(w) ? 1 : 0; });
      return { q, n };
    })
    .filter(x => x.n >= (words.size > 1 ? 3 : 1))
    .sort((a, b) => b.n - a.n)
    .map(x => x.q);
}

// Which answers to your own questions you've already opened, so new ones can
// be marked. Kept in this browser only.
const SEEN = 'cc_ask_seen_v1';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch { return {}; } };
export const newAnswers = (q) => Math.max(0, q.answers.length - (seen()[q.id] || 0));
export function markSeen(q) {
  try { localStorage.setItem(SEEN, JSON.stringify({ ...seen(), [q.id]: q.answers.length })); } catch { /* storage full or off */ }
}
const COMMON = new Set(['the', 'and', 'for', 'you', 'how', 'are', 'was', 'did', 'can', 'who', 'why', 'get', 'got', 'any', 'out', 'not', 'but', 'has', 'had', 'end', 'thi', 'doe', 'wa', 'much', 'been', 'being', 'after', 'before', 'someone', 'people', 'thing', 'what', 'when', 'where', 'which', 'with', 'your', 'have', 'that', 'this', 'about', 'there', 'were', 'would', 'should', 'could', 'like', 'really', 'know', 'does', 'from', 'into', 'they', 'them', 'than', 'then', 'just', 'some', 'most', 'more', 'good']);
