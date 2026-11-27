import { useEffect, useState } from 'react';
import { Lock, MessageCircleQuestion, Send, ShieldCheck, Handshake } from 'lucide-react';
import Autocomplete from './Autocomplete';
import ChapEmpty from './ChapEmpty';
import { COLLEGES } from '../utils/colleges';
import { INDUSTRIES } from '../utils/smartSearch';
import {
  initAskChap, askQuestion, answerQuestion, acceptConnect,
  questionsAskedBy, questionsFor, isConnected,
} from '../utils/askChapStore';

const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

// Ask a Chap. Students (and anyone else) can ask; alumni see the questions
// routed to them. Askers appear to alumni only as "Class of 2027 student",
// and contact details are shared per answer, only when both sides say yes.
export default function AskChap({ profile, isStudent, candidates, me, onCountChange }) {
  const [, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  const [ready, setReady] = useState(false);
  useEffect(() => { initAskChap().then(() => setReady(true)); }, []);

  const userId = profile?.user_id;
  const mine = ready ? questionsAskedBy(userId) : [];
  const inbox = ready && !isStudent ? questionsFor([profile?.id, profile?.user_id]).filter(q => q.askerId !== userId) : [];
  const waiting = inbox.filter(q => !q.answers.some(a => a.alumId === String(me?.id))).length;
  useEffect(() => { onCountChange?.(waiting); }, [waiting, onCountChange]);

  return (
    <div className="space-y-10 tab-in">
      <div className="max-w-2xl">
        <h2 className="font-heading text-3xl font-semibold tracking-tight text-ink">Ask a Chap</h2>
        <p className="mt-1 text-ink-muted">
          Ask about a college, a job or a field. We send it to a few alumni whose paths fit, and their answers come back here.
        </p>
        <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-heritage" strokeWidth={1.75} />
          <span>Alumni see you as “{profile?.grad_year ? `Class of ${profile.grad_year}` : 'Westlake'} {isStudent ? 'student' : 'grad'}”, not your name or email. You choose whether to connect with anyone who answers.</span>
        </p>
      </div>

      {!isStudent && (
        <section aria-labelledby="inbox-title" className="space-y-4">
          <h3 id="inbox-title" className="font-heading text-2xl font-semibold tracking-tight text-ink">
            Questions for you {waiting > 0 && <span className="ml-1 align-middle text-sm font-medium text-action-text">{waiting} waiting</span>}
          </h3>
          {inbox.length === 0 ? (
            <p className="text-ink-muted">Nothing yet. When a student asks something your path fits, it lands here.</p>
          ) : (
            <ul className="space-y-4">
              {inbox.map(q => <InboxItem key={q.id} q={q} me={me} onDone={refresh} />)}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="ask-title" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <AskForm profile={profile} candidates={candidates} onAsked={refresh} />
        <div className="space-y-4">
          <h3 id="ask-title" className="font-heading text-2xl font-semibold tracking-tight text-ink">Your questions</h3>
          {mine.length === 0 ? (
            <ChapEmpty avatar="red:scholar" title="No questions yet">Ask your first one and answers will show up here.</ChapEmpty>
          ) : (
            <ul className="space-y-4">{mine.map(q => <MyQuestion key={q.id} q={q} onDone={refresh} />)}</ul>
          )}
        </div>
      </section>
    </div>
  );
}

function AskForm({ profile, candidates, onAsked }) {
  const [text, setText] = useState('');
  const [tags, setTags] = useState({ college: profile?.target_colleges?.[0] || '', field: '', company: '' });
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    setBusy(true);
    const q = await askQuestion({ asker: profile || {}, question: text, tags, candidates });
    setBusy(false);
    setSent(q.routedTo.length);
    setText('');
    onAsked();
  };

  return (
    <form onSubmit={submit} className="space-y-4 bg-surface border border-rule p-5 sm:p-6 panel">
      <div>
        <label htmlFor="ask-q" className="label">Your question</label>
        <textarea id="ask-q" rows={4} required minLength={10} value={text} onChange={(e) => { setText(e.target.value); setSent(null); }} className="input"
          placeholder="What's the engineering program at Arkansas actually like?" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ask-college" className="label">College <span className="font-normal text-ink-faint">(optional)</span></label>
          <Autocomplete id="ask-college" name="college" value={tags.college} onChange={(e) => setTags(t => ({ ...t, college: e.target.value }))} suggestions={COLLEGES} placeholder="e.g. University of Arkansas" />
        </div>
        <div>
          <label htmlFor="ask-field" className="label">Field <span className="font-normal text-ink-faint">(optional)</span></label>
          <select id="ask-field" className="input cursor-pointer" value={tags.field} onChange={(e) => setTags(t => ({ ...t, field: e.target.value }))}>
            <option value="">Any field</option>
            {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="ask-company" className="label">Company <span className="font-normal text-ink-faint">(optional)</span></label>
        <input id="ask-company" className="input" value={tags.company} onChange={(e) => setTags(t => ({ ...t, company: e.target.value }))} placeholder="e.g. Google" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-ink-muted">{sent !== null && `Sent to ${sent} ${sent === 1 ? 'Chap' : 'Chaps'} whose paths fit.`}</p>
        <button type="submit" disabled={busy || text.trim().length < 10} className="btn btn-primary">
          <Send className="w-4 h-4" /> <span>{busy ? 'Sending' : 'Ask'}</span>
        </button>
      </div>
    </form>
  );
}

function MyQuestion({ q, onDone }) {
  return (
    <li className="bg-surface border border-rule p-5 panel">
      <p className="text-xs text-ink-faint">{when(q.createdAt)} · sent to {q.routedTo.length} {q.routedTo.length === 1 ? 'Chap' : 'Chaps'}</p>
      <p className="mt-1 font-medium text-ink">{q.question}</p>
      {q.answers.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">No answers yet.</p>
      ) : (
        <ul className="mt-4 space-y-4 border-t border-rule pt-4">
          {q.answers.map(a => {
            const connected = isConnected(q, a);
            return (
              <li key={a.alumId}>
                <p className="text-sm font-semibold text-ink">
                  {a.alumName}{a.alumClass ? ` ’${String(a.alumClass).slice(-2)}` : ''}
                  {a.alumRole && <span className="font-normal text-ink-muted"> · {a.alumRole}</span>}
                </p>
                <p className="mt-1 text-ink whitespace-pre-line">{a.text}</p>
                {connected ? (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-good"><Handshake className="w-4 h-4" /> Connected. Reach {a.alumName.split(' ')[0]} at {a.alumContact || 'the contact on their profile'}.</p>
                ) : a.openToConnect ? (
                  <button type="button" onClick={async () => { await acceptConnect(q.id, a.alumId); onDone(); }} className="btn btn-secondary btn-sm mt-2">
                    <Handshake className="w-4 h-4" /> <span>Connect with {a.alumName.split(' ')[0]}</span>
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function InboxItem({ q, me, onDone }) {
  const existing = q.answers.find(a => a.alumId === String(me?.id));
  const [text, setText] = useState('');
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const connected = existing && isConnected(q, existing);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    await answerQuestion(q.id, { alum: me, text, openToConnect: open });
    setBusy(false);
    onDone();
  };

  return (
    <li className="bg-surface border border-rule p-5 panel">
      <p className="flex items-center gap-2 text-xs text-ink-faint">
        <Lock className="w-3.5 h-3.5" /> {q.askerLabel} · {when(q.createdAt)}
        {Object.values(q.tags || {}).filter(Boolean).map(t => <span key={t} className="text-ink-muted">· {INDUSTRIES[t] || t}</span>)}
      </p>
      <p className="mt-1 font-medium text-ink">{q.question}</p>
      {existing ? (
        <div className="mt-3 border-t border-rule pt-3 text-sm">
          <p className="text-ink-muted">You answered:</p>
          <p className="mt-1 text-ink whitespace-pre-line">{existing.text}</p>
          {connected && <p className="mt-2 text-good">They'd like to connect. Their email: {q.askerEmail || 'not on file'}.</p>}
        </div>
      ) : (
        <form onSubmit={send} className="mt-3 space-y-3">
          <label htmlFor={`ans-${q.id}`} className="sr-only">Your answer</label>
          <textarea id={`ans-${q.id}`} rows={3} value={text} onChange={(e) => setText(e.target.value)} className="input" placeholder="What would you tell your younger self?" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="w-4 h-4" />
              Happy to connect if they want to
            </label>
            <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary btn-sm">
              <MessageCircleQuestion className="w-4 h-4" /> <span>Answer</span>
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
