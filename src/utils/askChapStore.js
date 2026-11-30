import { supabase } from './supabaseClient.js';
import { canonicalSchool } from './affinityTaxonomy.js';
import { detectField } from './alumniMatchingEngine.js';
import { INDUSTRIES, parseSmartQuery } from './smartSearch.js';

// Ask a Chap: a student asks a question, it is routed to a handful of alumni
// whose profiles fit, and answers come back through the app. The student is
// shown to alumni only as "Class of 2027 student". Contact details are shared
// only when both sides say yes for that particular answer.
//
// Persists to the `chap_questions` table (see supabase/alumni_platform.sql)
// and falls back to localStorage when Supabase is unavailable.

const K = 'cc_chap_questions_v1';
const ROUTE_TO = 5;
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
  try {
    const { data, error } = await supabase.from('chap_questions').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    _qs = (data || []).map(fromRow);
    _mode = 'supabase';
  } catch {
    _qs = lread();
    _mode = 'local';
  }
  return _mode;
}

async function persist(q) {
  _qs = [q, ..._qs.filter(x => x.id !== q.id)];
  if (_mode === 'supabase') {
    const { error } = await supabase.from('chap_questions').upsert([toRow(q)]);
    if (!error) return;
    _mode = 'local';
  }
  lwrite(_qs);
}

// Question tags. Besides the routing hints (college, field, company, city),
// tags carry a few bookkeeping fields so the table schema can stay as it is:
//   topic   one of TOPICS, for browsing
//   public  false when the asker keeps the answers private (default: shared)
//   why     { [alumId]: [{ k, v }] }, why each Chap was picked
//   passed  alum ids who passed it on, so it is never routed back to them
export const TOPICS = [
  { id: 'college', label: 'Applying to college', examples: ['How did you decide where to apply, and was it the right call?', 'What should I know before applying to UT Austin?'] },
  { id: 'major', label: 'Picking a major', examples: ['Did your major matter for the job you have now?', 'How hard is it to switch majors after freshman year?'] },
  { id: 'internship', label: 'Internships and first jobs', examples: ['How did you land your first internship?', 'What helped you most when looking for your first job?'] },
  { id: 'field', label: 'What a job is like', examples: ['What does a normal week look like in your job?', 'What do you wish you had known before going into law?'] },
  { id: 'city', label: 'Moving to a city', examples: ["What's it like moving to Denver without knowing anyone?", 'Where should I look for a first apartment in Dallas?'] },
  { id: 'switch', label: 'Changing careers', examples: ['How did you move from teaching into tech?', 'Was going back to school worth it for your career change?'] },
];
export const TOPIC_LABEL = Object.fromEntries(TOPICS.map(t => [t.id, t.label]));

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

/**
 * Score alumni against a question's tags and words. A named college or
 * company counts a little more than a field or city, since it's the most
 * specific thing an asker can say. Returns every alum with a
 * score and the reasons behind it ({ k: 'college' | 'field' | 'company' |
 * 'city' | 'major' | 'role' | 'open', v }), best first.
 */
export function rankAlumni({ question = '', tags = {} }, candidates = []) {
  const college = canonicalSchool(tags.college || '');
  const field = tags.field || detectField(question);
  const company = String(tags.company || '').toLowerCase().trim();
  const place = placeOf(tags.city, candidates);
  const qLow = String(question).toLowerCase();
  const words = qLow.split(/[^a-z]+/).filter(w => w.length > 4);
  const skip = new Set((tags.passed || []).map(String));

  return candidates.filter(c => !c.isStudent && !skip.has(String(c.id))).map(c => {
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
    if (c.openTo?.includes('career')) { s += 1; if (!reasons.length) reasons.push({ k: 'open' }); }
    return { id: String(c.id), c, s, reasons };
  }).sort((a, b) => b.s - a.s);
}

/** The best few alumni for a question: real matches first, else anyone open to questions. */
export function pickRecipients(q, candidates) {
  const ranked = rankAlumni(q, candidates);
  const hits = ranked.filter(x => x.s > 0);
  return (hits.length ? hits : ranked).slice(0, ROUTE_TO);
}

/** Kept for callers that only need ids. */
export const routeQuestion = (q, candidates) => pickRecipients(q, candidates).map(x => x.id);

export async function askQuestion({ asker, question, tags = {}, candidates, isStudent = true, share = true }) {
  const y = parseInt(asker.grad_year, 10);
  const who = isStudent ? 'student' : 'grad';
  const clean = Object.fromEntries(Object.entries(tags).filter(([, v]) => v));
  const picked = pickRecipients({ question, tags: clean }, candidates);
  const q = {
    id: genId(),
    askerId: asker.user_id || asker.id,
    askerLabel: y ? `Class of ${y} ${who}` : `Westlake ${who}`,
    askerEmail: asker.email || '',
    question: question.trim(),
    tags: {
      ...clean,
      topic: clean.topic || guessTopic(question),
      public: !!share,
      why: Object.fromEntries(picked.map(x => [x.id, x.reasons])),
    },
    routedTo: picked.map(x => x.id),
    answers: [],
    connectWith: [],
    createdAt: new Date().toISOString(),
  };
  await persist(q);
  return q;
}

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
  const next = rankAlumni({ question: q.question, tags: { ...q.tags, passed } }, candidates)
    .find(x => !routed.includes(x.id) && !answered.has(x.id) && x.id !== String(q.askerId));
  const why = { ...(q.tags?.why || {}) };
  delete why[me];
  if (next) why[next.id] = next.reasons;
  const updated = { ...q, routedTo: next ? [...routed, next.id] : routed, tags: { ...q.tags, passed, why } };
  await persist(updated);
  return updated;
}

/** The asker marks one answer as helpful, or takes that back. */
export async function markHelpful(id, alumId) {
  const q = _qs.find(x => x.id === id);
  if (!q) return null;
  const next = { ...q, answers: q.answers.map(a => (a.alumId === String(alumId) ? { ...a, helpful: !a.helpful } : a)) };
  await persist(next);
  return next;
}

export async function answerQuestion(id, { alum, text, openToConnect }) {
  const q = _qs.find(x => x.id === id);
  if (!q) return null;
  const answer = {
    alumId: String(alum.id),
    alumName: alum.name,
    alumClass: alum.gradYear || null,
    alumRole: [alum.primaryCareer, alum.company].filter(Boolean).join(' at '),
    alumContact: alum.contact || '',
    alumAvatar: alum.avatar || '',
    text: text.trim(),
    openToConnect: !!openToConnect,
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
export const storeMode = () => _mode;

/** Answered questions whose askers chose to share the answers, newest first. */
export const sharedAnswers = () => _qs.filter(q => q.tags?.public !== false && q.answers.length > 0);

/** Shared questions that look like this one, best match first. */
export function similarQuestions(text, pool, limit = 3) {
  const words = new Set(String(text).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3 && !COMMON.has(w)));
  if (words.size < 2) return [];
  return pool
    .map(q => {
      const theirs = new Set(String(q.question).toLowerCase().split(/[^a-z]+/));
      let n = 0;
      words.forEach(w => { if (theirs.has(w)) n += 1; });
      return { q, n };
    })
    .filter(x => x.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map(x => x.q);
}
const COMMON = new Set(['what', 'when', 'where', 'which', 'with', 'your', 'have', 'that', 'this', 'about', 'there', 'were', 'would', 'should', 'could', 'like', 'really', 'know', 'does', 'from', 'into', 'they', 'them', 'than', 'then', 'just', 'some', 'most', 'more', 'good']);
