import { createContext, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { fadeUp, listItem, spring, staggerDelay, transition } from '../lib/motion';
import SuccessCheck from './motion/SuccessCheck';
import DiamondBurst from './motion/DiamondBurst';
import SwapLabel from './motion/SwapLabel';
import { Skeleton } from './ui/Skeleton';
import SegmentedControl from './ui/SegmentedControl';
import { Sticker } from './hills';
import { Warbler } from './hills/motifs';
import { ArrowLeft, BookOpen, Briefcase, Building2, Check, ChevronDown, Forward, Handshake, Lock, MapPin, MessageCircleQuestion, School, Search, Send, ShieldCheck, Shuffle, ThumbsUp, X } from 'lucide-react';
import Autocomplete from './Autocomplete';
import ChapAvatar from './ChapAvatar';
import ClassBadge from './ClassBadge';
import ChapEmpty from './ChapEmpty';
import RevealedContact from './RevealedContact';
import { COLLEGES } from '../utils/colleges';
import { INDUSTRIES } from '../utils/smartSearch';
import {
  initAskChap, askQuestion, answerQuestion, acceptConnect, passQuestion, markHelpful,
  questionsAskedBy, questionsFor, isConnected, publicQuestions, similarQuestions, widenQuietQuestions,
  detectTags, pickRecipients, storeMode, TOPICS, TOPIC_LABEL,
} from '../utils/askChapStore';
import { sampleQuestions } from '../utils/askChapSamples';

// Runs a store action; a failure (e.g. the server refused it) is shown, not swallowed.
const tryOr = async (action, then) => {
  try { await action(); } catch (err) { window.alert(err.message); }
  then?.();
};
const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const first = (name = '') => String(name).split(' ')[0];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const TAG_KEYS = ['college', 'field', 'company', 'city'];
const tagLabel = (k, v) => (k === 'field' ? INDUSTRIES[v] || v : v);

// Why a Chap was picked, said to the asker ("Went to Baylor") or to the Chap
// themself ("You went to Baylor").
function reasonText(r, you = false) {
  const lower = (v) => String(v || '').toLowerCase();
  switch (r.k) {
    case 'college': return you ? `You went to ${r.v}` : `Went to ${r.v}`;
    case 'field': return you ? `You work in ${lower(r.v)}` : `Works in ${lower(r.v)}`;
    case 'company': return you ? `You ${r.past ? 'worked' : 'work'} at ${r.v}` : `${r.past ? 'Worked' : 'Works'} at ${r.v}`;
    case 'city': return you ? `You live in ${r.v}` : `Lives in ${r.v}`;
    case 'major': return you ? `You studied ${r.v}` : `Studied ${r.v}`;
    case 'role': return you ? `Your work as ${lower(r.v)}` : r.v;
    case 'open': return you ? 'You are open to career questions' : 'Open to career questions';
    default: return '';
  }
}

// Ask a Chap. Anyone can ask; alumni see the questions routed to them. Askers
// appear to alumni only as "Class of 2027 student", and contact details are
// shared per answer, only when both sides say yes. Answers the asker chose to
// share can be read by everyone under "Browse answers".
// Lets the alumni named here (who a question goes to, who answered) open their
// full profile. `find` turns an id into a candidate; `open` shows it.
const ViewChap = createContext(null);

export default function AskChap({ profile, isStudent, candidates, me, onCountChange, onViewChap }) {
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  const [ready, setReady] = useState(false);
  useEffect(() => { initAskChap().then(() => setReady(true)); }, []);
  // Questions nobody has answered in three days go to a couple more alumni.
  const haveCandidates = candidates.length > 0;
  useEffect(() => {
    if (!ready || !haveCandidates) return;
    widenQuietQuestions(candidates).then(n => { if (n) setTick(t => t + 1); });
    // Once per load, when the alumni list arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, haveCandidates]);

  const userId = profile?.user_id;
  const myId = String(me?.id ?? '');
  const mine = ready ? questionsAskedBy(userId) : [];
  const inbox = ready && !isStudent ? questionsFor([profile?.id, profile?.user_id]).filter(q => q.askerId !== userId) : [];
  const answeredByMe = (q) => q.answers.some(a => a.alumId === myId);
  const waiting = inbox.filter(q => !answeredByMe(q)).length;
  useEffect(() => { onCountChange?.(waiting); }, [waiting, onCountChange]);

  // Everything people can read: shared answers, plus examples in the offline demo.
  const library = useMemo(() => {
    if (!ready) return [];
    const real = publicQuestions().filter(q => q.askerId !== userId);
    const samples = storeMode() === 'local' ? sampleQuestions(candidates) : [];
    return [...real, ...samples].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    // tick re-reads the store after an answer, a pass or a new question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId, candidates, tick]);

  // With questions waiting, open on them; otherwise on asking. Chosen once,
  // when the questions load, so answering the last one doesn't switch tabs.
  const [view, setView] = useState(null);
  if (ready && view === null) setView(waiting > 0 ? 'inbox' : 'browse');
  const current = view || 'browse';
  const [browse, setBrowse] = useState({ query: '', topic: '', openId: null, sort: 'new' });
  const [draft, setDraft] = useState('');

  const openAnswer = (q) => { setBrowse({ query: '', topic: '', openId: q.id, sort: 'new' }); setView('browse'); };
  const askInstead = (text) => { setDraft(text); setView('ask'); };

  const viewChap = useMemo(() => {
    if (!onViewChap) return null;
    const byId = new Map(candidates.map(c => [String(c.id), c]));
    return { find: (id) => byId.get(String(id)), open: onViewChap };
  }, [candidates, onViewChap]);

  const tabs = [
    { value: 'browse', label: 'Questions' },
    { value: 'ask', label: mine.length ? `Ask · yours (${mine.length})` : 'Ask' },
    ...(!isStudent ? [{ value: 'inbox', label: waiting > 0 ? `For you (${waiting})` : 'For you' }] : []),
  ];

  return (
    <ViewChap.Provider value={viewChap}>
    <div className="space-y-8 tab-in">
      <div className="max-w-2xl">
        <Sticker tone="flat" className="block text-[15px]">Answers from alumni</Sticker>
        <h2 className="font-heading text-4xl text-ink">Ask a Chap</h2>
        <p className="mt-1 text-ink-muted">
          Ask about a college, a job, a field or a city. We send it to a few alumni whose paths fit, and their answers come back here. You can also read answers other Chaps already got.
        </p>
        <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-heritage" strokeWidth={1.75} />
          <span>Alumni see you as “{profile?.grad_year ? `Class of ${profile.grad_year}` : 'Westlake'} {isStudent ? 'student' : 'grad'}”, not your name or email. You choose whether to connect with anyone who answers.</span>
        </p>
      </div>

      <SegmentedControl options={tabs} value={current} onChange={setView} label="Ask a Chap" className="w-full sm:w-fit" />

      <div role="tabpanel" aria-label={tabs.find(t => t.value === current)?.label}>
        {current === 'ask' && (
          <section className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
            <AskForm
              key={draft}
              initialText={draft}
              profile={profile}
              isStudent={isStudent}
              candidates={candidates}
              library={library}
              onAsked={refresh}
              onOpenAnswer={openAnswer}
            />
            <div className="space-y-4">
              <h3 className="font-heading text-2xl text-ink">Your questions</h3>
              {!ready ? (
                <QuestionSkeletons label="Loading your questions" />
              ) : mine.length === 0 ? (
                <ChapEmpty avatar="red:scholar" title="No questions yet">Ask about a college, a major, a job or a city. Answers from Chaps show up here.</ChapEmpty>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence>
                    {mine.map((q, i) => <MyQuestion key={q.id} q={q} index={i} candidates={candidates} onDone={refresh} />)}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </section>
        )}

        {current === 'browse' && (
          <QuestionBoard
            ready={ready}
            library={library}
            state={browse}
            setState={setBrowse}
            canAnswer={!isStudent}
            me={me}
            userId={userId}
            onAsk={askInstead}
            onDone={refresh}
          />
        )}

        {current === 'inbox' && (
          <Inbox ready={ready} inbox={inbox} me={me} candidates={candidates} answeredByMe={answeredByMe} onDone={refresh} />
        )}
      </div>
    </div>
    </ViewChap.Provider>
  );
}

// A Chap's name that opens their profile, or plain text when there's no
// profile to open (a sample answer from someone who isn't in the list).
function ChapName({ id, children, className = '' }) {
  const ctx = useContext(ViewChap);
  const chap = ctx?.find(id);
  if (!chap) return <span className={className}>{children}</span>;
  return (
    <button type="button" onClick={() => ctx.open(chap)} aria-haspopup="dialog" className={`cursor-pointer text-left underline-offset-4 decoration-2 hover:underline ${className}`}>
      {children}
    </button>
  );
}

function QuestionSkeletons({ label }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={label}>
      {[0, 1].map(i => (
        <div key={i} className="blk cut p-5 space-y-2.5" aria-hidden="true">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Ask */

function AskForm({ initialText = '', profile, isStudent, candidates, library, onAsked, onOpenAnswer }) {
  const [text, setText] = useState(initialText);
  const [topic, setTopic] = useState('');
  const [aim, setAim] = useState({ college: '', field: '', company: '', city: '' });
  const [ignored, setIgnored] = useState([]);
  const [share, setShare] = useState(true);
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);

  // Typing stays snappy; the matching below catches up a beat later.
  const typed = useDeferredValue(text);
  const detected = useMemo(() => detectTags(typed, candidates), [typed, candidates]);
  const tags = Object.fromEntries(TAG_KEYS.map(k => [k, aim[k] || (!ignored.includes(k) && detected[k]) || '']));
  const picked = TAG_KEYS.filter(k => detected[k] && !aim[k] && !ignored.includes(k));
  const tagKey = TAG_KEYS.map(k => tags[k]).join('|');
  const enough = typed.trim().length >= 10;
  const recipients = useMemo(
    () => (enough ? pickRecipients({ question: typed, tags }, candidates) : []),
    // tagKey stands in for tags, which is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enough, typed, tagKey, candidates],
  );
  const similar = useMemo(() => similarQuestions(typed, library.filter(q => q.answers.length)), [typed, library]);
  const strong = recipients.some(r => r.s > 1);

  const fillExample = (ex) => {
    setText(ex);
    setSent(null);
    boxRef.current?.focus();
  };

  const [sendError, setSendError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    setBusy(true);
    setSendError('');
    let q;
    try {
      q = await askQuestion({ asker: profile || {}, question: text, tags: { ...tags, topic }, candidates, isStudent, share });
    } catch (err) {
      setSendError(err.message);
      setBusy(false);
      return;
    }
    setBusy(false);
    setSent(q.routedTo.length);
    setText('');
    setTopic('');
    setIgnored([]);
    setAim({ college: '', field: '', company: '', city: '' });
    onAsked();
  };

  const topicInfo = TOPICS.find(t => t.id === topic);

  return (
    <form onSubmit={submit} className="space-y-5 blk cut p-5 sm:p-6">
      {sendError && <p role="alert" className="text-sm font-medium text-bad">{sendError}</p>}
      <div>
        <p className="label">What is it about? <span className="font-normal text-ink-faint">(optional)</span></p>
        <SegmentedControl
          look="chips"
          label="What is it about?"
          options={TOPICS.map(t => ({ value: t.id, label: t.label }))}
          value={topic}
          onChange={(v) => setTopic(cur => (cur === v ? '' : v))}
        />
        {topicInfo && (
          <div className="mt-3 space-y-1.5">
            <p className="text-sm text-ink-muted">Start from one of these, or write your own:</p>
            <ul className="space-y-1.5">
              {topicInfo.examples.map(ex => (
                <li key={ex}>
                  <button type="button" onClick={() => fillExample(ex)} className="text-left text-sm text-action-text underline decoration-1 underline-offset-2 hover:decoration-2 cursor-pointer">
                    {ex}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="ask-q" className="label">Your question</label>
        <textarea
          ref={boxRef}
          id="ask-q"
          rows={4}
          required
          minLength={10}
          value={text}
          onChange={(e) => { setText(e.target.value); setSent(null); }}
          aria-describedby="ask-q-help"
          className="input"
          placeholder="What's the engineering program at Arkansas actually like?"
        />
        <p id="ask-q-help" className="mt-1.5 text-sm text-ink-muted">Name the college, job, company or city you mean. That is how it reaches the right Chaps.</p>
      </div>

      {picked.length > 0 && (
        <div>
          <p className="text-sm text-ink-muted">From your question:</p>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {picked.map(k => (
              <li key={k} className="inline-flex items-center gap-1 h-8 pl-3 pr-1 text-sm font-medium text-ink bg-sunken border border-rule">
                {tagLabel(k, detected[k])}
                <button
                  type="button"
                  onClick={() => setIgnored(list => [...list, k])}
                  aria-label={`Don't use ${tagLabel(k, detected[k])}`}
                  className="inline-flex h-7 w-7 items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="group border-t border-rule pt-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          Aim it at a college, field, company or city
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ask-college" className="label">College</label>
            <Autocomplete id="ask-college" name="college" value={aim.college} onChange={(e) => setAim(t => ({ ...t, college: e.target.value }))} suggestions={COLLEGES} placeholder="e.g. University of Arkansas" />
          </div>
          <div>
            <label htmlFor="ask-field" className="label">Field</label>
            <select id="ask-field" className="input cursor-pointer" value={aim.field} onChange={(e) => setAim(t => ({ ...t, field: e.target.value }))}>
              <option value="">Any field</option>
              {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ask-company" className="label">Company</label>
            <input id="ask-company" className="input" value={aim.company} onChange={(e) => setAim(t => ({ ...t, company: e.target.value }))} placeholder="e.g. Google" />
          </div>
          <div>
            <label htmlFor="ask-city" className="label">City</label>
            <input id="ask-city" className="input" value={aim.city} onChange={(e) => setAim(t => ({ ...t, city: e.target.value }))} placeholder="e.g. Denver" />
          </div>
        </div>
      </details>

      {similar.length > 0 && (
        <div className="border-l-4 border-heritage bg-sunken/60 p-4">
          <p className="text-sm font-semibold text-ink">Already answered</p>
          <ul className="mt-2 space-y-2">
            {similar.map(q => (
              <li key={q.id}>
                <button type="button" onClick={() => onOpenAnswer(q)} className="text-left text-sm text-action-text underline decoration-1 underline-offset-2 hover:decoration-2 cursor-pointer">
                  {q.question}
                </button>
                <span className="text-sm text-ink-faint"> · {plural(q.answers.length, 'answer')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {enough && (
        <div className="border-t border-rule pt-4">
          <p className="text-sm font-semibold text-ink">
            {recipients.length === 0 ? 'No alumni to send it to yet' : `Goes to ${plural(recipients.length, 'Chap')}`}
          </p>
          {recipients.length === 0 ? (
            <p className="mt-1 text-sm text-ink-muted">Your question will be saved, and you can ask again once more alumni join.</p>
          ) : (
            <>
              {!strong && <p className="mt-1 text-sm text-ink-muted">No close match yet, so it goes to Chaps who are open to questions. Naming a college, field or city helps.</p>}
              <ul className="mt-2 space-y-2">
                {recipients.map(({ c, reasons }) => (
                  <li key={c.id} className="flex items-center gap-3">
                    <ChapAvatar avatar={c.avatar} seed={c.id || c.name} size={32} className="shrink-0 border border-rule" />
                    <div className="min-w-0 text-sm leading-snug">
                      <p className="font-medium text-ink"><ChapName id={c.id}>{c.name}</ChapName> <ClassBadge year={c.gradYear} className="ml-1" /></p>
                      <p className="text-ink-muted truncate">{reasons.length ? reasons.slice(0, 2).map(r => reasonText(r)).join(' · ') : [c.primaryCareer, c.company].filter(Boolean).join(' at ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <label className="flex items-start gap-2.5 text-sm text-ink">
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 w-4 h-4 shrink-0" />
        <span>Let other Chaps read the answers <span className="block text-ink-muted">Your name is never shown, only your class year.</span></span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-ink-muted">
          <AnimatePresence initial={false}>
            {sent !== null && (
              <motion.span
                key="sent"
                className="inline-flex items-center gap-1.5"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: transition.base }}
                exit={{ opacity: 0, transition: transition.exit }}
              >
                <SuccessCheck size={16} className="text-good" />
                <span>{sent > 0 ? `Sent to ${plural(sent, 'Chap')}. Answers show up under Your questions.` : 'Saved. No alumni to send it to yet.'}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </p>
        <button type="submit" disabled={busy || text.trim().length < 10} className="btn btn-primary">
          <SwapLabel
            state={busy ? 'busy' : 'idle'}
            states={{
              idle: <><Send className="w-4 h-4" /><span>Send question</span></>,
              busy: <><Send className="w-4 h-4" /><span>Sending…</span></>,
            }}
          />
        </button>
      </div>
    </form>
  );
}

function AnswerBody({ a, children }) {
  return (
    <div className="flex gap-3">
      <ChapAvatar avatar={a.alumAvatar} seed={a.alumId || a.alumName} size={36} className="shrink-0 border border-rule" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">
          <ChapName id={a.alumId}>{a.alumName}</ChapName> <ClassBadge year={a.alumClass} className="ml-1" />
          {a.alumRole && <span className="block font-normal text-ink-muted">{a.alumRole}</span>}
        </p>
        <p className="mt-1.5 text-ink whitespace-pre-line">{a.text}</p>
        {children}
      </div>
    </div>
  );
}

function MyQuestion({ q, index = 0, candidates, onDone }) {
  const byId = useMemo(() => new Map(candidates.map(c => [String(c.id), c])), [candidates]);
  const sentTo = q.routedTo.map(id => byId.get(id)).filter(Boolean);
  const n = q.routedTo.length;
  const answered = q.answers.length;
  const shared = q.tags?.public !== false;

  return (
    <motion.li
      layout="position"
      variants={listItem}
      custom={staggerDelay(index)}
      initial="hidden"
      animate="show"
      exit="exit"
      transition={{ layout: spring.soft }}
      className="blk cut p-5"
    >
      <p className="text-xs text-ink-faint">
        {when(q.createdAt)}{q.tags?.topic && ` · ${TOPIC_LABEL[q.tags.topic]}`} · {shared ? 'Answers shared' : 'Private'}
      </p>
      <p className="mt-1 font-medium text-ink">{q.question}</p>
      <div className="mt-3 flex items-center gap-3">
        {sentTo.length > 0 && (
          <span className="flex -space-x-2" aria-hidden="true">
            {sentTo.slice(0, 5).map(c => <ChapAvatar key={c.id} avatar={c.avatar} seed={c.id || c.name} size={26} className="border-2 border-surface" />)}
          </span>
        )}
        <p className="text-sm text-ink-muted">
          {n === 0 ? 'No alumni matched yet.' : answered === 0 ? `Sent to ${plural(n, 'Chap')}. No answers yet.` : `${answered} of ${n} answered`}
        </p>
      </div>
      {answered > 0 && (
        <ul className="mt-4 space-y-5 border-t border-rule pt-4">
          {q.answers.map(a => {
            const connected = isConnected(q, a);
            return (
              <li key={a.alumId}>
                <AnswerBody a={a}>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={!!a.helpful}
                      onClick={() => tryOr(() => markHelpful(q.id, a.alumId), onDone)}
                      className="chip h-8"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" /> {a.helpful ? 'Helpful' : 'This helped'}
                    </button>
                    {connected ? (
                      <RevealedContact targetId={a.alumId} fallback={a.alumContact}>
                        {({ contact }) => <p className="flex items-center gap-1.5 text-sm text-good"><Handshake className="w-4 h-4" /> Connected. Reach {first(a.alumName)} at {contact || 'the contact on their profile'}.</p>}
                      </RevealedContact>
                    ) : a.openToConnect ? (
                      <button type="button" onClick={() => tryOr(() => acceptConnect(q.id, a.alumId), onDone)} className="btn btn-secondary btn-sm">
                        <Handshake className="w-4 h-4" /> <span>Connect with {first(a.alumName)}</span>
                      </button>
                    ) : null}
                  </div>
                </AnswerBody>
              </li>
            );
          })}
        </ul>
      )}
    </motion.li>
  );
}

/* ---------------------------------------------------------------- Board */

// The question board, laid out like the Q&A boards people already know
// (Stack Overflow's list, Discourse's categories): one row per question with
// its answer count up front, sort tabs for newest, unanswered and most
// helpful, topics down the side, and a question opens into its own thread
// with the answer the asker found helpful pinned first.
const TOPIC_ICON = { college: School, major: BookOpen, internship: Briefcase, field: Building2, city: MapPin, switch: Shuffle };
const SORTS = [
  { value: 'new', label: 'Newest' },
  { value: 'open', label: 'Unanswered' },
  { value: 'helpful', label: 'Most helpful' },
];

function AnswerCount({ q }) {
  const n = q.answers.length;
  const helped = q.answers.some(a => a.helpful);
  const look = helped ? 'border-good bg-good text-surface' : n ? 'border-good text-good' : 'border-rule text-ink-faint';
  return (
    <div className={`flex w-[68px] shrink-0 flex-col items-center justify-center rounded-md border px-2 py-2 ${look}`}>
      <span className="flex items-center gap-1 text-lg font-semibold leading-none tabular">
        {helped && <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />}{n}
      </span>
      <span className="mt-1 text-[11px] leading-none">{n === 1 ? 'answer' : 'answers'}</span>
      <span className="sr-only">{helped ? ', one marked helpful' : ''}</span>
    </div>
  );
}

function TopicTag({ id, onClick, active = false }) {
  if (!id || !TOPIC_LABEL[id]) return null;
  const Icon = TOPIC_ICON[id] || MessageCircleQuestion;
  const cls = `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12.5px] ${active ? 'border-ink bg-ink text-surface' : 'border-rule text-ink-muted'}`;
  const body = <><Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />{TOPIC_LABEL[id]}</>;
  return onClick
    ? <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} cursor-pointer hover:border-rule-strong`}>{body}</button>
    : <span className={cls}>{body}</span>;
}

function QuestionBoard({ ready, library, state, setState, canAnswer, me, userId, onAsk, onDone }) {
  const { query, topic, openId, sort = 'new' } = state;
  const set = (patch) => setState(s => ({ ...s, ...patch }));
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const helpfulCount = (q) => q.answers.filter(a => a.helpful).length;

  const matches = library.filter(q =>
    words.every(w => `${q.question} ${q.answers.map(a => `${a.text} ${a.alumRole}`).join(' ')}`.toLowerCase().includes(w)));
  const counts = Object.fromEntries(TOPICS.map(t => [t.id, matches.filter(q => q.tags?.topic === t.id).length]));
  let results = matches.filter(q => !topic || q.tags?.topic === topic);
  if (sort === 'open') results = results.filter(q => q.answers.length === 0);
  if (sort === 'helpful') {
    results = results.filter(q => q.answers.length > 0)
      .sort((a, b) => helpfulCount(b) - helpfulCount(a) || b.answers.length - a.answers.length);
  }

  const openQ = openId && library.find(q => q.id === openId);
  if (openQ) {
    return (
      <QuestionThread
        q={openQ}
        canAnswer={canAnswer && !openQ.sample && openQ.askerId !== userId && !openQ.answers.some(a => a.alumId === String(me?.id))}
        me={me}
        onBack={() => set({ openId: null })}
        onDone={onDone}
      />
    );
  }

  return (
    <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label htmlFor="answers-search" className="sr-only">Search questions</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
              <input id="answers-search" type="search" value={query} onChange={(e) => set({ query: e.target.value })} placeholder="Search questions and answers" autoComplete="off" className="input pl-11" />
            </div>
          </div>
          <button type="button" onClick={() => onAsk(query.trim())} className="btn btn-primary">
            <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" /> <span>Ask a question</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule">
          <div role="group" aria-label="Sort questions" className="flex gap-1">
            {SORTS.map(s => (
              <button
                key={s.value}
                type="button"
                aria-pressed={sort === s.value}
                onClick={() => set({ sort: s.value })}
                className={`-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-medium ${sort === s.value ? 'border-westlake-red text-ink' : 'border-transparent text-ink-muted hover:text-ink'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="pb-2 text-sm text-ink-muted" aria-live="polite">{plural(results.length, 'question')}</p>
        </div>

        {!ready ? (
          <QuestionSkeletons label="Loading questions" />
        ) : library.length === 0 ? (
          <ChapEmpty
            avatar="blue:scholar"
            title="No questions yet"
            action={<button type="button" onClick={() => onAsk('')} className="btn btn-primary"><MessageCircleQuestion className="w-4 h-4" /> <span>Ask the first one</span></button>}
          >
            Questions show up here when the asker chooses to share them, along with the answers alumni give.
          </ChapEmpty>
        ) : results.length === 0 ? (
          <div className="card-pro p-6 max-w-xl space-y-3">
            <p className="font-medium text-ink">{sort === 'open' ? 'Every question here has an answer.' : 'Nothing matches that yet.'}</p>
            <p className="text-ink-muted">Ask it, and we'll send it to a few alumni whose paths fit.</p>
            <button type="button" onClick={() => onAsk(query.trim())} className="btn btn-primary btn-sm">
              <MessageCircleQuestion className="w-4 h-4" /> <span>Ask this question</span>
            </button>
          </div>
        ) : (
          <ul className="card-pro divide-y divide-rule overflow-hidden">
            {results.map(q => {
              const top = q.answers.find(a => a.helpful) || q.answers[0];
              const hints = TAG_KEYS.map(k => q.tags?.[k] && tagLabel(k, q.tags[k])).filter(Boolean);
              return (
                <li key={q.id} data-q={q.id} className="flex gap-4 p-4 sm:p-5">
                  <AnswerCount q={q} />
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => set({ openId: q.id })} className="cursor-pointer text-left text-[16.5px] font-semibold leading-snug text-ink underline-offset-4 hover:underline">
                      {q.question}
                    </button>
                    {top && (
                      <p className="mt-1.5 text-sm text-ink-muted line-clamp-2">
                        <span className="font-medium text-ink">{first(top.alumName)}:</span> {top.text}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <TopicTag id={q.tags?.topic} />
                      {hints.map(h => <span key={h} className="rounded-full bg-sunken px-2.5 py-0.5 text-[12.5px] text-ink-muted">{h}</span>)}
                      <span className="ml-auto text-[12.5px] text-ink-faint">
                        {q.askerLabel} · {when(q.createdAt)}
                        {q.sample && <span className="ml-2 rounded border border-rule px-1.5 text-ink-muted">Example</span>}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <aside className="space-y-6 lg:sticky lg:top-24">
        <nav aria-label="Topics">
          <h3 className="mb-2 text-sm font-semibold text-ink">Topics</h3>
          <ul className="space-y-0.5">
            <li>
              <button type="button" onClick={() => set({ topic: '' })} aria-pressed={!topic} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm ${!topic ? 'bg-sunken font-semibold text-ink' : 'text-ink-muted hover:bg-sunken'}`}>
                <MessageCircleQuestion className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" /><span className="flex-1">All questions</span><span className="tabular text-ink-faint">{matches.length}</span>
              </button>
            </li>
            {TOPICS.map(t => {
              const Icon = TOPIC_ICON[t.id] || MessageCircleQuestion;
              const on = topic === t.id;
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => set({ topic: on ? '' : t.id })} aria-pressed={on} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm ${on ? 'bg-sunken font-semibold text-ink' : 'text-ink-muted hover:bg-sunken'}`}>
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" /><span className="flex-1">{t.label}</span><span className="tabular text-ink-faint">{counts[t.id]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="card-pro p-4 text-sm text-ink-muted">
          <h3 className="mb-1.5 font-semibold text-ink">Who answers</h3>
          <p>Each question goes to three alumni whose college, company, field or city fits. If nobody answers in three days, two more get it.</p>
          <p className="mt-2">Nobody is sent more than three questions a week, so no one alum ends up with all of them. Alumni can answer anything on the board too.</p>
        </div>
      </aside>
    </section>
  );
}

function QuestionThread({ q, canAnswer, me, onBack, onDone }) {
  const answers = [...q.answers].sort((a, b) => (b.helpful ? 1 : 0) - (a.helpful ? 1 : 0));
  const hints = TAG_KEYS.map(k => q.tags?.[k] && tagLabel(k, q.tags[k])).filter(Boolean);
  const backRef = useRef(null);
  useEffect(() => { backRef.current?.focus(); }, []);
  return (
    <section className="max-w-3xl space-y-5">
      <button ref={backRef} type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All questions
      </button>
      <header className="border-b border-rule pb-5">
        <h3 className="font-sans text-2xl font-semibold leading-snug tracking-normal text-ink">{q.question}</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <TopicTag id={q.tags?.topic} />
          {hints.map(h => <span key={h} className="rounded-full bg-sunken px-2.5 py-0.5 text-[12.5px] text-ink-muted">{h}</span>)}
          <span className="text-[12.5px] text-ink-faint">Asked by a {q.askerLabel.replace(/^Class/, 'class')} · {when(q.createdAt)}</span>
        </div>
      </header>

      <h4 className="text-sm font-semibold text-ink">{answers.length ? plural(answers.length, 'answer') : 'No answers yet'}</h4>
      {answers.length === 0 && <p className="text-ink-muted">It went to a few alumni whose paths fit. Answers show up here.</p>}
      <ul className="space-y-4">
        {answers.map(a => (
          <li key={a.alumId} className={`card-pro p-5 ${a.helpful ? 'border-good!' : ''}`}>
            {a.helpful && (
              <p className="mb-3 flex items-center gap-1.5 text-sm font-medium text-good">
                <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" /> The asker found this helpful
              </p>
            )}
            <AnswerBody a={a} />
          </li>
        ))}
      </ul>
      {canAnswer && (
        <div className="card-pro p-5">
          <p className="text-sm font-semibold text-ink">Your answer</p>
          <AnswerForm q={q} me={me} onDone={onDone} compact />
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Inbox */

function Inbox({ ready, inbox, me, candidates, answeredByMe, onDone }) {
  const [note, setNote] = useState('');
  // Sorted once on arrival, so a question you answer stays put (and plays its
  // check) instead of jumping to the answered list.
  const [doneAtStart] = useState(() => new Set(inbox.filter(answeredByMe).map(q => q.id)));
  const open = inbox.filter(q => !doneAtStart.has(q.id));
  const done = inbox.filter(q => doneAtStart.has(q.id));

  const pass = async (q) => {
    try {
      await passQuestion(q.id, me?.id, candidates);
      setNote('Passed on. It went to another Chap.');
    } catch (err) {
      setNote(`Couldn't pass it on: ${err.message}`);
    }
    onDone();
  };

  return (
    <section className="space-y-4 max-w-3xl">
      <p className="text-ink-muted">Questions sent to you because something in your profile fits. Answer what you can and pass on the rest.</p>
      <p role="status" className="text-sm text-good">{note}</p>
      {!ready ? (
        <QuestionSkeletons label="Loading questions for you" />
      ) : inbox.length === 0 ? (
        <div className="flex items-center gap-4 max-w-xl">
          <Warbler className="w-20" />
          <p className="text-ink-muted">Nothing yet. When someone asks about your college, your field or your city, the question lands here.</p>
        </div>
      ) : (
        <>
          {open.length > 0 && (
            <ul className="space-y-4">
              {open.map(q => <InboxItem key={q.id} q={q} me={me} onDone={onDone} onPass={() => pass(q)} />)}
            </ul>
          )}
          {done.length > 0 && (
            <>
              <h3 className="pt-4 font-heading text-2xl text-ink">You answered</h3>
              <ul className="space-y-4">
                {done.map(q => <InboxItem key={q.id} q={q} me={me} onDone={onDone} />)}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

function InboxItem({ q, me, onDone, onPass }) {
  const existing = q.answers.find(a => a.alumId === String(me?.id));
  const why = (q.tags?.why?.[String(me?.id)] || []).map(r => reasonText(r, true)).filter(Boolean);
  const hints = TAG_KEYS.map(k => q.tags?.[k] && tagLabel(k, q.tags[k])).filter(Boolean);
  const others = q.answers.filter(a => a.alumId !== String(me?.id)).length;
  const connected = existing && isConnected(q, existing);
  // Set when you answer here, so the burst plays for a new answer only.
  const [justAnswered, setJustAnswered] = useState(false);

  return (
    <li className="blk cut p-5">
      <p className="flex items-start gap-1.5 text-xs text-ink-faint">
        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{[q.askerLabel, when(q.createdAt), TOPIC_LABEL[q.tags?.topic], ...hints].filter(Boolean).join(' · ')}</span>
      </p>
      <p className="mt-1 font-medium text-ink">{q.question}</p>
      {!existing && why.length > 0 && <p className="mt-1.5 text-sm text-ink-muted">Sent to you because: {why.join(' · ')}.</p>}
      {!existing && others > 0 && <p className="mt-1 text-sm text-ink-muted">{plural(others, 'other Chap has', 'other Chaps have')} answered.</p>}
      <AnimatePresence mode="wait" initial={false}>
        {existing ? (
          <motion.div key="answered" variants={fadeUp} initial="hidden" animate="show" exit="exit" className="mt-3 border-t border-rule pt-3 text-sm">
            <p className="flex items-center gap-1.5 text-ink-muted">
              <span className="relative inline-flex">
                <SuccessCheck size={16} className="text-good" delay={0.1} />
                {justAnswered && <DiamondBurst delay={0.15} rx={30} ry={24} />}
              </span>
              You answered:
            </p>
            <p className="mt-1 text-ink whitespace-pre-line">{existing.text}</p>
            {existing.helpful && <p className="mt-2 flex items-center gap-1.5 text-good"><ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" /> They marked your answer as helpful.</p>}
            {connected && (
              <RevealedContact fn="asker_contact" args={{ p_question: q.id }} fallback={q.askerEmail}>
                {({ contact }) => <p className="mt-2 text-good">They'd like to connect. Reach them at {contact || 'the contact on their profile'}.</p>}
              </RevealedContact>
            )}
          </motion.div>
        ) : (
          <motion.div key="form" variants={fadeUp} initial="hidden" animate="show" exit="exit">
            <AnswerForm q={q} me={me} onDone={() => { setJustAnswered(true); onDone(); }} onPass={onPass} />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function AnswerForm({ q, me, onDone, onPass, compact = false }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    try {
      await answerQuestion(q.id, { alum: me, text, openToConnect: open });
    } catch (err) {
      setError(`Couldn't send your answer: ${err.message}`);
      setBusy(false);
      return;
    }
    setBusy(false);
    onDone();
  };

  const id = `ans-${q.id}`;
  return (
    <form onSubmit={send} className="mt-3 space-y-3">
      {error && <p role="alert" className="text-sm font-medium text-bad">{error}</p>}
      <label htmlFor={id} className="sr-only">Your answer</label>
      <textarea
        id={id}
        rows={compact ? 3 : 4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-describedby={`${id}-help`}
        className="input"
        placeholder="What worked for you, and what would you do differently?"
      />
      <p id={`${id}-help`} className="text-sm text-ink-muted">
        {q.tags?.public !== false ? 'The asker shared this question, so other Chaps can read your answer with your name and class year.' : 'Only the asker sees your answer.'}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="w-4 h-4" />
          Happy to connect if they want to
        </label>
        <div className="flex flex-wrap gap-2">
          {onPass && (
            <button type="button" onClick={onPass} className="btn btn-ghost btn-sm">
              <Forward className="w-4 h-4" aria-hidden="true" /> <span>Pass to another Chap</span>
            </button>
          )}
          <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary btn-sm">
            <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" /> <span>Send answer</span>
          </button>
        </div>
      </div>
    </form>
  );
}
