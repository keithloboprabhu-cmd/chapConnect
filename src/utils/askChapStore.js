import { supabase } from './supabaseClient.js';
import { canonicalSchool } from './affinityTaxonomy.js';
import { detectField } from './alumniMatchingEngine.js';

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

/** Score alumni against a question's tags and words; return the best few ids. */
export function routeQuestion({ question = '', tags = {} }, candidates) {
  const college = canonicalSchool(tags.college || '');
  const field = detectField(`${tags.field || ''} ${question}`);
  const company = String(tags.company || '').toLowerCase().trim();
  const words = String(question).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 4);

  const scored = candidates.filter(c => !c.isStudent).map(c => {
    let s = 0;
    if (college && (c.schools || []).some(x => canonicalSchool(x) === college)) s += 3;
    if (field && c.industry === field) s += 3;
    if (company && [c.company, ...(c.pastCompanies || [])].some(x => String(x || '').toLowerCase() === company)) s += 3;
    // A company named in the question itself counts too ("a job at Google").
    if (!company && c.company && c.company.length > 2 && String(question).toLowerCase().includes(c.company.toLowerCase())) s += 2;
    if (c.openTo?.includes('career')) s += 1;
    const hay = [c.primaryCareer, c.primaryMajor, c.company].join(' ').toLowerCase();
    if (words.some(w => hay.includes(w))) s += 1;
    return { id: String(c.id), s };
  });
  const hits = scored.filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  return (hits.length ? hits : scored).slice(0, ROUTE_TO).map(x => x.id);
}

export async function askQuestion({ asker, question, tags, candidates }) {
  const y = parseInt(asker.grad_year, 10);
  const q = {
    id: genId(),
    askerId: asker.user_id || asker.id,
    askerLabel: y ? `Class of ${y} student` : 'Westlake student',
    askerEmail: asker.email || '',
    question: question.trim(),
    tags,
    routedTo: routeQuestion({ question, tags }, candidates),
    answers: [],
    connectWith: [],
    createdAt: new Date().toISOString(),
  };
  await persist(q);
  return q;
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
