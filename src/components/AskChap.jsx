import { createContext, useContext, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Forward, GraduationCap, Handshake, History, Lightbulb, MessageCircleQuestion, PenLine, Search, Send, Shuffle, ThumbsUp } from 'lucide-react';
import { fadeUp } from '../lib/motion';
import SuccessCheck from './motion/SuccessCheck';
import DiamondBurst from './motion/DiamondBurst';
import { Skeleton } from './ui/Skeleton';
import Autocomplete from './Autocomplete';
import ClassBadge from './ClassBadge';
import InitialsAvatar from './InitialsAvatar';
import RevealedContact from './RevealedContact';
import { COLLEGES } from '../utils/colleges';
import { INDUSTRIES } from '../utils/smartSearch';
import { starterQuestions } from '../utils/askStarters';
import {
  initAskChap, askQuestion, answerQuestion, acceptConnect, passQuestion, markHelpful,
  questionsAskedBy, questionsFor, isConnected, publicQuestions, searchQuestions, widenQuietQuestions,
  openToStudents, newAnswers, markSeen, detectTags, pickRecipients, askerTraits, askerLabel, canShowName, studentLabel, storeMode, TOPICS,
} from '../utils/askChapStore';
import { sampleQuestions } from '../utils/askChapSamples';

const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const first = (name = '') => String(name).split(' ')[0];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const nameList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const AIM_KEYS = ['college', 'field', 'company', 'city'];
const MIN = 10; // characters in a question
const PAGE = 8;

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
    case 'activity': return you ? `You did ${lower(r.v)} at Westlake` : `Did ${lower(r.v)} at Westlake`;
    case 'class': return you ? `You liked ${lower(r.v)} class` : `Liked ${lower(r.v)} class`;
    case 'year': return you ? 'You were at Westlake around then' : 'At Westlake around then';
    case 'open': return you ? 'You are open to career questions' : 'Open to career questions';
    default: return '';
  }
}

// Lets the alumni named here (who a question goes to, who answered) open their
// full profile. `find` turns an id into a candidate; `open` shows it.
const ViewChap = createContext(null);

// Ask a Chap, as one page with no tabs, in the order people need it:
//   1. the question waiting for you, one at a time;
//   2. one box to ask alumni for advice, swap Westlake memories or ask current
//      students, which looks for an existing answer and shows who will
//      get the question while you type;
//   3. your own questions, with new answers marked;
//   4. everything others have asked, read in place.
// Askers appear as "Class of 2027 student" unless they choose to show their
// name (members under 18 can't), and contact details are
// shared per answer, only when both sides say yes. Alumni can answer anything;
// students can answer questions about Westlake, shown by class year only.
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
  const byMe = (q) => q.answers.some(a => a.alumId === myId);
  const mine = ready ? questionsAskedBy(userId) : [];
  // Alumni get questions picked for them; students share the ones for students.
  const inbox = ready && !isStudent ? questionsFor([profile?.id, profile?.user_id]).filter(q => q.askerId !== userId) : [];
  const waiting = !ready ? [] : isStudent ? openToStudents(userId, myId, askerTraits(profile, true).activities)
    : inbox.filter(q => !byMe(q)).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const answered = ready ? [...new Set([...inbox, ...publicQuestions()])].filter(byMe) : [];
  const fresh = mine.reduce((n, q) => n + newAnswers(q), 0);
  useEffect(() => { onCountChange?.(waiting.length, fresh); }, [waiting.length, fresh, onCountChange]);

  // Everything people can read: shared questions, plus examples in development.
  const library = useMemo(() => {
    if (!ready) return [];
    const real = publicQuestions().filter(q => q.askerId !== userId);
    const samples = storeMode() === 'local' ? sampleQuestions(candidates).filter(x => !real.some(q => q.id === x.id)) : [];
    return [...real, ...samples].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    // tick re-reads the store after an answer, a pass or a new question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId, candidates, tick]);

  const [find, setFind] = useState('');
  const feedRef = useRef(null);
  const showAll = (text) => {
    setFind(text);
    requestAnimationFrame(() => { feedRef.current?.scrollIntoView({ block: 'start' }); feedRef.current?.focus({ preventScroll: true }); });
  };

  const viewChap = useMemo(() => {
    if (!onViewChap) return null;
    const byId = new Map(candidates.map(c => [String(c.id), c]));
    return { find: (id) => byId.get(String(id)), open: onViewChap };
  }, [candidates, onViewChap]);

  return (
    <ViewChap.Provider value={viewChap}>
      <div className="mx-auto max-w-[760px] space-y-10 tab-in">
        <div className="space-y-6">
          <header>
            <h2 className="font-heading text-4xl text-ink">Ask a Chap</h2>
            <p className="mt-1 text-ink-muted">Get advice from alumni, swap Westlake memories, or hear from students there now.</p>
          </header>

          {ready && <Queue isStudent={isStudent} waiting={waiting} answered={answered} me={me} candidates={candidates} onDone={refresh} />}
          <Composer profile={profile} isStudent={isStudent} candidates={candidates} library={library} onAsked={refresh} onShowAll={showAll} />
        </div>

        {mine.length > 0 && <MyQuestions mine={mine} candidates={candidates} onDone={refresh} />}

        <Feed
          ref={feedRef}
          ready={ready}
          library={library}
          find={find}
          onClearFind={() => setFind('')}
          canAnswer={(q) => !byMe(q) && (!isStudent || !!q.tags?.audience)} // library holds only public questions
          isStudent={isStudent}
          me={me}
          onDone={refresh}
        />

        {answered.length > 0 && <Answered items={answered} myId={myId} />}
        <HowItWorks isStudent={isStudent} />
      </div>
    </ViewChap.Provider>
  );
}

/* --------------------------------------------------------------- Shared */

// A Chap's name that opens their profile, or plain text when there's no
// profile to open (a sample answer from someone who isn't in the list).
function ChapName({ id, children }) {
  const ctx = useContext(ViewChap);
  const chap = ctx?.find(id);
  if (!chap) return <span>{children}</span>;
  return (
    <button type="button" onClick={() => ctx.open(chap)} aria-haspopup="dialog" className="-my-1 cursor-pointer py-1 text-left underline-offset-4 decoration-2 hover:underline">
      {children}
    </button>
  );
}

// A heading that takes focus when it replaces what you were just using, so
// keyboard and screen reader users land on what changed.
function Landing({ focus = true, children, ...rest }) {
  const ref = useRef(null);
  // Once, as it appears.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (focus) ref.current?.focus({ preventScroll: true }); }, []);
  return <h3 ref={ref} tabIndex={-1} {...rest}>{children}</h3>;
}

function Answer({ a, children }) {
  return (
    <div className="flex gap-3">
      {a.student
        ? <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sunken text-ink"><GraduationCap className="h-5 w-5" strokeWidth={1.75} /></span>
        : <InitialsAvatar name={a.alumName} seed={a.alumId || a.alumName} size={36} />}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-ink">
          <span className="font-semibold">{a.student ? a.alumName : <ChapName id={a.alumId}>{a.alumName}</ChapName>}</span> {!a.student && <ClassBadge year={a.alumClass} className="ml-1" />}
          {a.alumRole && <span className="block text-ink-muted">{a.alumRole}</span>}
        </p>
        <p className="mt-1.5 text-ink whitespace-pre-line">{a.text}</p>
        {children}
      </div>
    </div>
  );
}

// Runs one action at a time: `busy` while it's going, `error` if it's refused.
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      return await action();
    } catch (err) {
      setError(err.message);
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

// Ctrl or Cmd + Enter sends; Enter alone starts a new line.
const sendOnEnter = (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.currentTarget.form.requestSubmit(); }
};

/* ------------------------------------------------------ For alumni: queue */

function Queue({ isStudent, waiting, answered, me, candidates, onDone }) {
  const [skipped, setSkipped] = useState([]);
  const [done, setDone] = useState(null); // 'answered' | a note after passing one on
  const [moved, setMoved] = useState(false); // past the first question, so focus follows
  // Skipping puts an alum's question at the back; a student's is just hidden.
  const queue = [...waiting.filter(q => !skipped.includes(q.id)), ...(isStudent ? [] : waiting.filter(q => skipped.includes(q.id)))];
  const q = queue[0];
  const helped = answered.filter(x => x.answers.some(a => a.alumId === String(me?.id) && a.helpful)).length;

  if (!q && !done) return null;
  const why = q ? (q.tags?.why?.[String(me?.id)] || []).map(r => reasonText(r, true)).filter(Boolean) : [];

  return (
    <section aria-labelledby="ask-queue" className="card-pro overflow-hidden border-l-4! border-l-westlake-red! p-5 sm:p-6">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" variants={fadeUp} initial="hidden" animate="show" exit="exit" className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="relative inline-flex">
              <SuccessCheck size={28} className="text-good" />
              {done === 'answered' && <DiamondBurst delay={0.15} rx={34} ry={28} />}
            </span>
            <div className="min-w-0 flex-1">
              <Landing id="ask-queue" className="font-sans text-lg font-semibold tracking-normal text-ink outline-none">
                {done === 'answered' ? 'Answer sent. Thank you!' : done}
              </Landing>
              <p className="text-sm text-ink-muted">
                {done === 'answered' && `That's ${plural(answered.length, 'question')} you've answered${helped ? `, and ${helped} marked helpful` : ''}. `}
                {!q && 'Nothing else is waiting for you.'}
              </p>
            </div>
            {q && (
              <button type="button" onClick={() => { setMoved(true); setDone(null); }} className="btn btn-primary">
                <span>Next question</span> <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div key={q.id} variants={fadeUp} initial="hidden" animate="show" exit="exit">
            <p className="text-sm font-semibold text-action-text">
              {isStudent ? 'A question for Westlake students' : waiting.length === 1 ? 'A question for you' : `${waiting.length} questions for you`}
            </p>
            <Landing focus={moved} id="ask-queue" className="mt-1.5 font-sans text-xl font-semibold leading-snug tracking-normal text-ink outline-none">{q.question}</Landing>
            <p className="mt-1.5 text-sm text-ink-muted">
              {q.askerLabel}, {when(q.createdAt)}{why.length > 0 && `. Sent to you because ${why.slice(0, 2).map(w => w.replace(/^You/, 'you')).join(' and ')}.`}
            </p>
            <AnswerForm
              q={q}
              me={me}
              isStudent={isStudent}
              onDone={() => { setDone('answered'); onDone(); }}
              onPass={isStudent ? null : async () => {
                const before = q.routedTo.length;
                const after = await passQuestion(q.id, me?.id, candidates);
                setDone(after && after.routedTo.length >= before ? 'Passed on to another Chap.' : 'Passed on.');
                onDone();
              }}
              onSkip={isStudent || waiting.length > 1 ? () => { setMoved(true); setSkipped(s => [...s.filter(id => id !== q.id), q.id]); } : null}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function AnswerForm({ q, me, isStudent, autoFocus = false, onDone, onPass, onSkip }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(true);
  const { busy, error, run } = useAction();
  const id = `ans-${q.id}`;

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    run(async () => { await answerQuestion(q.id, { alum: me, text, openToConnect: open && !isStudent, isStudent, sample: q.sample ? q : null }); onDone(); });
  };

  return (
    <form onSubmit={send} className="mt-4 space-y-3">
      <label htmlFor={id} className="sr-only">Your answer</label>
      <textarea
        id={id}
        rows={3}
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={sendOnEnter}
        aria-describedby={`${id}-help`}
        className="input [field-sizing:content] min-h-24"
        placeholder={q.tags?.audience ? 'Two or three sentences is plenty. What comes to mind?' : "Two or three sentences is plenty. What do you wish you'd known?"}
      />
      {!isStudent && (
        <label className="flex items-start gap-2.5 text-sm text-ink">
          <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
          <span>I'm happy to connect <span className="text-ink-muted">(if they say yes, you'll each see the other's contact details)</span></span>
        </label>
      )}
      {error && <p role="alert" className="text-sm font-medium text-bad">Couldn't do that: {error}</p>}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary">
          <Send className="w-4 h-4" aria-hidden="true" /> <span>{busy ? 'Sending…' : 'Send answer'}</span>
        </button>
        {onPass && (
          <button type="button" disabled={busy} onClick={() => run(onPass)} className="btn btn-ghost">
            <Forward className="w-4 h-4" aria-hidden="true" /> <span>Pass it on</span>
          </button>
        )}
        {onSkip && <button type="button" onClick={onSkip} className="btn btn-ghost"><span>Skip for now</span></button>}
        <p id={`${id}-help`} className="w-full text-sm text-ink-muted">
          {isStudent ? `Everyone on ChapConnect can read this. You're shown as “${studentLabel(me?.gradYear, me?.isGrad)}”, not by name.`
            : q.tags?.public !== false ? 'Everyone on ChapConnect can read your answer, with your name and class year.' : 'Only the person who asked sees your answer.'}
          {!isStudent && q.askerLabel?.includes('student') && ' Keep it about school, college and careers.'}
        </p>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ Ask */

// The three ways to ask, and what each one says.
const MODES = [
  { id: 'advice', label: 'Get advice', Icon: Lightbulb, title: () => 'What do you want to know?' },
  { id: 'westlake', label: 'Westlake memories', Icon: History, title: (student) => (student ? 'What do you want to know about Westlake back then?' : 'What do you want to reminisce about?') },
  { id: 'students', label: 'Ask students', Icon: GraduationCap, title: (student) => (student ? 'What do you want to ask other students?' : 'What do you want to ask students at Westlake now?') },
];

function Composer({ profile, isStudent, candidates, library, onAsked, onShowAll }) {
  const [mode, setMode] = useState('advice');
  const [page, setPage] = useState(0);          // which starters are showing
  const [text, setText] = useState('');
  const [aim, setAim] = useState({});          // only what the asker changed; the rest is read from the question
  const [aiming, setAiming] = useState(false);
  const [share, setShare] = useState(true);
  const [anonymous, setAnonymous] = useState(true);
  const [short, setShort] = useState(false);
  const [sent, setSent] = useState(null);
  const { busy, error, run } = useAction();
  const boxRef = useRef(null);
  const uid = useId();

  const audience = mode === 'advice' ? '' : mode;
  const toStudents = mode === 'students';
  const ideas = useMemo(() => starterQuestions(profile, isStudent, candidates, mode), [profile, isStudent, candidates, mode]);
  const starters = ideas.length > 3 ? [0, 1, 2].map(i => ideas[(page * 3 + i) % ideas.length]) : ideas;
  const traits = useMemo(() => askerTraits(profile, isStudent), [profile, isStudent]);

  // Typing stays snappy; the matching below catches up a beat later.
  const typed = useDeferredValue(text);
  const enough = typed.trim().length >= MIN;
  const detected = useMemo(() => detectTags(typed, candidates), [typed, candidates]);
  // Colleges, jobs and cities steer advice; the other two go by Westlake ties.
  const tags = audience ? { audience } : Object.fromEntries(AIM_KEYS.map(k => [k, aim[k] ?? detected[k] ?? '']));
  const tagKey = Object.values(tags).join('|');
  const recipients = useMemo(
    () => (enough ? pickRecipients({ question: typed, tags }, candidates, { asker: traits }) : []),
    // tagKey stands in for tags, which is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enough, typed, tagKey, candidates, traits],
  );
  const matches = useMemo(() => (typed.trim().length > 2 ? searchQuestions(typed, library.filter(q => q.answers.length)) : []), [typed, library]);
  const strong = !!audience || recipients.some(r => r.s > 1);
  // Members under 18 always ask anonymously; everyone else can choose.
  const canName = canShowName(profile, isStudent);
  const label = `“${askerLabel(profile, isStudent, canName && !anonymous)}”`;

  const use = (starter) => {
    setText(starter);
    setShort(false);
    const box = boxRef.current;
    box?.focus();
    requestAnimationFrame(() => box?.setSelectionRange(starter.length, starter.length));
  };

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (text.trim().length < MIN) { setShort(true); boxRef.current?.focus(); return; }
    run(async () => {
      const q = await askQuestion({ asker: profile || {}, question: text, tags, candidates, isStudent, share, named: canName && !anonymous });
      setSent({ n: q.routedTo.length, toStudents: !!toStudents, names: candidates.filter(c => q.routedTo.includes(String(c.id))).map(c => first(c.name)) });
      setText('');
      setAim({});
      setAiming(false);
      setAnonymous(true);
      onAsked();
    });
  };

  if (sent) {
    return (
      <section className="card-pro p-5 sm:p-6" aria-labelledby={`${uid}-sent`}>
        <div className="flex items-start gap-4">
          <span className="relative inline-flex">
            <SuccessCheck size={32} className="text-good" />
            <DiamondBurst delay={0.15} rx={40} ry={32} />
          </span>
          <div className="min-w-0 flex-1">
            <Landing id={`${uid}-sent`} className="font-sans text-lg font-semibold tracking-normal text-ink outline-none">
              {sent.toStudents ? 'Posted for Westlake students' : sent.n ? `Sent to ${nameList(sent.names)}` : 'Question posted'}
            </Landing>
            <p className="mt-1 text-ink-muted">
              {sent.toStudents ? 'Any student here can answer. Answers show up below, under Your questions.'
                : sent.n ? "Answers show up below, under Your questions. If nobody answers in three days, we'll ask two more alumni." : "There's no one to send it to yet. It's below, under Your questions, and answers will show up there."}
            </p>
            <button type="button" onClick={() => { setSent(null); requestAnimationFrame(() => boxRef.current?.focus()); }} className="btn btn-secondary mt-4">
              <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" /> <span>Ask another</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const goes = plural(recipients.length, 'Chap');
  const canShare = !toStudents;
  return (
    <form onSubmit={submit} noValidate className="card-pro p-5 sm:p-6">
      <div role="group" aria-label="Who to ask" className="ask-modes">
        {MODES.map(({ id, label: name, Icon }) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setPage(0); setAiming(false); }}>
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" /> <span>{name}</span>
          </button>
        ))}
      </div>
      <label htmlFor={`${uid}-q`} className="mt-5 block text-lg font-semibold text-ink">{MODES.find(m => m.id === mode).title(isStudent)}</label>
      <textarea
        ref={boxRef}
        id={`${uid}-q`}
        rows={2}
        value={text}
        onChange={(e) => { setText(e.target.value); setShort(false); }}
        onKeyDown={sendOnEnter}
        aria-invalid={short || undefined}
        aria-describedby={short ? `${uid}-short` : `${uid}-who`}
        className="input mt-2.5 min-h-[4.75rem] text-[17px]! leading-relaxed [field-sizing:content]"
        placeholder="Type your question"
      />
      {short && <p id={`${uid}-short`} role="alert" className="mt-2 text-sm font-medium text-bad">Write a full question so people know what you mean.</p>}

      {!text.trim() && starters.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">Ideas for you</p>
            {ideas.length > 3 && (
              <button type="button" onClick={() => setPage(n => n + 1)} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
                <Shuffle className="h-4 w-4" aria-hidden="true" /> More ideas
              </button>
            )}
          </div>
          <ul className="mt-1 flex flex-wrap gap-2">
            {starters.map((s, i) => (
              <li key={s} className={`max-w-full ${i > 1 ? 'hidden sm:block' : ''}`}><button type="button" onClick={() => use(s)} className="ask-starter">{s}</button></li>
            ))}
          </ul>
        </div>
      )}

      {matches.length > 0 && (
        <section className="mt-5" aria-label="Already answered">
          <h3 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-ink"><Search className="w-4 h-4" aria-hidden="true" /> Already answered</h3>
          <ul className="mt-2 divide-y divide-rule rounded-md border border-rule">
            {matches.slice(0, 2).map(q => (
              <li key={q.id}>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3.5 py-2.5 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">{q.question}</span>
                    <span className="shrink-0 text-sm font-normal text-ink-muted">{plural(q.answers.length, 'answer')}</span>
                    <ChevronDown className="w-4 h-4 shrink-0 text-ink-faint transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="space-y-4 px-3.5 pb-4 pt-1">{q.answers.map(a => <Answer key={a.alumId} a={a} />)}</div>
                </details>
              </li>
            ))}
          </ul>
          {matches.length > 2 && <button type="button" onClick={() => onShowAll(text)} className="mt-1 min-h-11 cursor-pointer text-sm font-medium text-action-text underline underline-offset-4">See all {matches.length}</button>}
        </section>
      )}

      {enough && recipients.length > 0 && (
        <section className="mt-5" aria-label="Who gets your question">
          <h3 className="font-sans text-sm font-semibold tracking-normal text-ink">Goes to</h3>
          {!strong && <p className="mt-0.5 text-sm text-ink-muted">No close match yet. Name a college, job or city to reach the right people.</p>}
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {recipients.map(({ c, reasons }) => (
              <li key={c.id} className="flex items-center gap-2.5 rounded-md border border-rule p-2.5">
                <InitialsAvatar name={c.name} seed={c.id || c.name} size={34} />
                <div className="min-w-0 text-sm leading-snug">
                  <p className="font-semibold text-ink"><ChapName id={c.id}>{first(c.name)}</ChapName> <ClassBadge year={c.gradYear} className="ml-0.5" /></p>
                  <p className="text-[13px] text-ink-muted line-clamp-2">{reasons.length ? reasonText(reasons[0]) : [c.primaryCareer, c.company].filter(Boolean).join(' at ')}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="sr-only" role="status">{enough && recipients.length ? `Goes to ${goes}` : ''}</p>

      {enough && !audience && (
        <div>
          <button type="button" aria-expanded={aiming} aria-controls={`${uid}-aim`} onClick={() => setAiming(v => !v)} className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
            Change who gets it <ChevronDown className={`w-4 h-4 transition-transform ${aiming ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {aiming && (
            <div id={`${uid}-aim`} className="grid gap-4 pb-2 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-college`} className="label">Went to</label>
                <Autocomplete id={`${uid}-college`} name="college" value={tags.college} onChange={(e) => setAim(t => ({ ...t, college: e.target.value }))} suggestions={COLLEGES} placeholder="Any college" />
              </div>
              <div>
                <label htmlFor={`${uid}-field`} className="label">Works in</label>
                <select id={`${uid}-field`} className="input cursor-pointer" value={tags.field} onChange={(e) => setAim(t => ({ ...t, field: e.target.value }))}>
                  <option value="">Any field</option>
                  {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor={`${uid}-company`} className="label">Works at</label>
                <input id={`${uid}-company`} className="input" value={tags.company} onChange={(e) => setAim(t => ({ ...t, company: e.target.value }))} placeholder="Any company" />
              </div>
              <div>
                <label htmlFor={`${uid}-city`} className="label">Lives in</label>
                <input id={`${uid}-city`} className="input" value={tags.city} onChange={(e) => setAim(t => ({ ...t, city: e.target.value }))} placeholder="Any city" />
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-sm font-medium text-bad">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-rule pt-4">
        <div className="min-w-[15rem] flex-1 text-sm text-ink-muted">
          <div className="space-y-2.5">
            {canName ? (
              <label id={`${uid}-who`} className="flex cursor-pointer items-start gap-2.5">
                <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
                <span><span className="font-medium text-ink">Remain anonymous</span><span className="block" aria-live="polite">You'll show as {label}.</span></span>
              </label>
            ) : <p id={`${uid}-who`}>You'll show as {label}, not by name.</p>}
            {canShare && text.trim() && (
              <label className="flex cursor-pointer items-center gap-2.5 font-medium text-ink">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-4 w-4 shrink-0" />
                Let others read the answers
              </label>
            )}
            {toStudents && <p>Every student here can answer, and everyone can read it.{!isStudent && " Keep it about Westlake, college and careers, and don't ask for personal details."}</p>}
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full sm:w-auto">
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{busy ? 'Sending…' : toStudents ? 'Ask students' : enough && recipients.length ? `Ask ${goes}` : 'Ask'}</span>
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------- Your questions */

function MyQuestions({ mine, candidates, onDone }) {
  const [all, setAll] = useState(false);
  const shown = all ? mine : mine.slice(0, 3);
  return (
    <section aria-labelledby="ask-mine">
      <h3 id="ask-mine" className="font-heading text-2xl text-ink">Your questions</h3>
      <ul className="card-pro mt-3 divide-y divide-rule overflow-hidden">
        {shown.map(q => <MyQuestion key={q.id} q={q} candidates={candidates} onDone={onDone} />)}
      </ul>
      {mine.length > shown.length && <button type="button" onClick={() => setAll(true)} className="btn btn-secondary btn-sm mt-3">Show all {mine.length}</button>}
    </section>
  );
}

function MyQuestion({ q, candidates, onDone }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const { busy, error, run } = useAction();
  const fresh = newAnswers(q);
  const n = q.answers.length;
  const names = q.routedTo.map(id => candidates.find(c => String(c.id) === String(id))).filter(Boolean).map(c => first(c.name));

  const toggle = () => {
    if (!open && fresh) { markSeen(q); onDone(); }
    setOpen(!open);
  };
  const toStudents = q.tags?.audience === 'students';
  const status = n > 0 ? plural(n, 'answer')
    : toStudents ? 'Open to every student'
    : names.length ? `Waiting on ${nameList(names)}`
      : q.routedTo.length ? `Sent to ${plural(q.routedTo.length, 'Chap')}` : 'No alumni matched yet';

  const text = (
    <span className="min-w-0 flex-1">
      <span className="ask-question">{q.question}</span>
      <span className="mt-1 block text-sm text-ink-muted">
        {fresh > 0 && <span className="mr-2 inline-block rounded-full bg-westlake-red px-2.5 py-0.5 text-[13px] font-semibold text-white">{plural(fresh, 'new answer')}</span>}
        {fresh > 0 && fresh === n ? '' : `${status} · `}{when(q.createdAt)}{q.tags?.public === false && ' · Private'}
      </span>
    </span>
  );
  if (!n) return <li className="px-4 py-3.5 sm:px-5">{text}</li>;

  return (
    <li>
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls={panel} className="ask-row">
        {text}
        <ChevronDown className={`mt-0.5 w-5 h-5 shrink-0 text-ink-faint transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <ul id={panel} className="tab-in space-y-5 px-4 pb-5 pt-1 sm:px-5">
          {q.answers.map(a => (
            <li key={a.alumId}>
              <Answer a={a}>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" disabled={busy} aria-pressed={!!a.helpful} onClick={() => run(async () => { await markHelpful(q.id, a.alumId); onDone(); })} className="chip">
                    <ThumbsUp className="w-4 h-4" aria-hidden="true" /> This helped
                  </button>
                  {a.openToConnect && !isConnected(q, a) && (
                    <button type="button" disabled={busy} onClick={() => run(async () => { await acceptConnect(q.id, a.alumId); onDone(); })} className="btn btn-secondary btn-sm">
                      <Handshake className="w-4 h-4" aria-hidden="true" /> <span>Connect with {first(a.alumName)}</span>
                    </button>
                  )}
                </div>
                {a.openToConnect && !isConnected(q, a) && <p className="mt-2 text-sm text-ink-muted">If you connect, you and {first(a.alumName)} see each other's contact details.</p>}
                {isConnected(q, a) && (
                  <RevealedContact targetId={a.alumId} fallback={a.alumContact}>
                    {({ contact }) => <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-good"><Handshake className="mt-0.5 w-4 h-4 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">Connected. Reach {first(a.alumName)} at {contact || 'the contact on their profile'}.</span></p>}
                  </RevealedContact>
                )}
              </Answer>
            </li>
          ))}
          {error && <li role="alert" className="text-sm font-medium text-bad">Couldn't do that: {error}</li>}
        </ul>
      )}
    </li>
  );
}

/* ----------------------------------------------------------------- Feed */

function Feed({ ref, ready, library, find, onClearFind, canAnswer, isStudent, me, onDone }) {
  const [topic, setTopic] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const open = library.filter(q => !q.answers.length && canAnswer(q));
  const chips = [
    { id: '', label: 'All' },
    ...(open.length ? [{ id: 'open', label: `Needs an answer (${open.length})` }] : []),
    ...TOPICS.filter(t => library.some(q => q.tags?.topic === t.id)).map(t => ({ id: t.id, label: t.label })),
  ];
  const pool = find ? searchQuestions(find, library) : library;
  const active = chips.some(c => c.id === topic) ? topic : '';
  const results = pool.filter(q => !active || (active === 'open' ? open.includes(q) : q.tags?.topic === active));

  return (
    <section aria-labelledby="ask-feed" className="scroll-mt-28 outline-none" ref={ref} tabIndex={-1}>
      <h3 id="ask-feed" className="font-heading text-2xl text-ink">What other Chaps are asking</h3>

      {!ready ? (
        <div className="card-pro mt-3 space-y-3 p-5" aria-busy="true" aria-label="Loading questions">
          <Skeleton className="h-4 w-4/5" /><Skeleton className="h-3 w-3/5" /><Skeleton className="h-4 w-3/4" />
        </div>
      ) : library.length === 0 ? (
        <p className="mt-2 text-ink-muted">Nothing here yet. Questions people choose to share, and their answers, will show up here.</p>
      ) : (
        <>
          {find ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-3 text-ink-muted" role="status">
              <span>{plural(results.length, 'question')} like “{find.trim()}”</span>
              <button type="button" onClick={onClearFind} className="min-h-11 cursor-pointer font-medium text-action-text underline underline-offset-4">Show all</button>
            </p>
          ) : library.length > 4 && chips.length > 2 && (
            <div role="group" aria-label="Filter questions" className="ask-chips">
              {chips.map(c => (
                <button key={c.id} type="button" aria-pressed={active === c.id} onClick={() => { setTopic(c.id); setLimit(PAGE); }} className="chip shrink-0">{c.label}</button>
              ))}
            </div>
          )}
          <ul className="card-pro mt-3 divide-y divide-rule overflow-hidden">
            {results.slice(0, limit).map(q => <FeedItem key={q.id} q={q} canAnswer={canAnswer(q)} isStudent={isStudent} me={me} onDone={onDone} />)}
          </ul>
          {results.length > limit && <button type="button" onClick={() => setLimit(l => l + PAGE)} className="btn btn-secondary btn-sm mt-3">Show more</button>}
        </>
      )}
    </section>
  );
}

function FeedItem({ q, canAnswer, isStudent, me, onDone }) {
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const panel = useId();
  const answers = [...q.answers].sort((a, b) => (b.helpful ? 1 : 0) - (a.helpful ? 1 : 0));
  const top = answers[0];
  const meta = [q.askerLabel, when(q.createdAt), q.sample && 'Example'].filter(Boolean).join(' · ');
  const answerIt = canAnswer && (writing
    ? <AnswerForm q={q} me={me} isStudent={isStudent} autoFocus onDone={() => { setWriting(false); setOpen(true); onDone(); }} />
    : (
      <button type="button" onClick={() => { setWriting(true); if (top) setOpen(true); }} className="ask-answer">
        <PenLine className="h-4 w-4" aria-hidden="true" /> Answer
        <span className="sr-only"> “{q.question}”</span>
      </button>
    ));

  if (!top) {
    return (
      <li data-q={q.id} className="px-4 py-4 sm:px-5">
        <p className="ask-question">{q.question}</p>
        <p className="mt-1 text-sm text-ink-muted">No answers yet · {meta}</p>
        {answerIt}
      </li>
    );
  }
  return (
    <li data-q={q.id}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={panel} className="ask-row">
        <span className="min-w-0 flex-1">
          <span className="ask-question">{q.question}</span>
          {!open && <span className="mt-1.5 text-[15px] leading-relaxed text-ink-muted line-clamp-2"><span className="font-medium text-ink">{first(top.alumName)}:</span> {top.text}</span>}
          <span className="mt-1.5 block text-sm text-ink-muted">
            {top.helpful && <Check className="mr-1 inline-block h-4 w-4 align-[-3px] text-good" strokeWidth={2.5} aria-hidden="true" />}
            {plural(answers.length, 'answer')}{top.helpful && <span className="sr-only">, one marked helpful</span>} · {meta}
          </span>
        </span>
        <ChevronDown className={`mt-0.5 w-5 h-5 shrink-0 text-ink-faint transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={panel} className="tab-in px-4 pb-5 pt-1 sm:px-5">
          <ul className="space-y-5">{answers.map(a => <li key={a.alumId}><Answer a={a} /></li>)}</ul>
        </div>
      )}
      {answerIt && <div className={`px-4 sm:px-5 ${writing ? 'pb-5' : 'relative -mt-4 w-fit pb-1'}`}>{answerIt}</div>}
    </li>
  );
}

/* ---------------------------------------------------- Answers you gave */

function Answered({ items, myId }) {
  const given = items.map(q => ({ q, a: q.answers.find(a => a.alumId === myId) }));
  const helped = given.filter(x => x.a.helpful).length;
  const connected = given.filter(x => isConnected(x.q, x.a));
  return (
    <section aria-labelledby="ask-given">
      <h3 id="ask-given" className="font-heading text-2xl text-ink">Your answers</h3>
      <p className="mt-1 text-ink-muted">You've answered {plural(items.length, 'question')}.{helped > 0 && ` ${helped} marked helpful.`}</p>
      {connected.map(({ q }) => (
        <RevealedContact key={q.id} fn="asker_contact" args={{ p_question: q.id }} fallback={q.askerEmail}>
          {({ contact }) => (
            <p className="mt-3 flex items-start gap-2 font-medium text-good">
              <Handshake className="mt-0.5 w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">Someone wants to connect about “{q.question}” Reach them at {contact || 'the contact on their profile'}.</span>
            </p>
          )}
        </RevealedContact>
      ))}
      <ul className="card-pro mt-3 divide-y divide-rule overflow-hidden">
        {given.map(({ q, a }) => (
          <li key={q.id}>
            <details className="group">
              <summary className="ask-row list-none [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="ask-question">{q.question}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                    {a.helpful && <><ThumbsUp className="w-4 h-4 text-good" aria-hidden="true" /> They said it helped ·</>} {when(a.at || q.createdAt)}
                  </span>
                </span>
                <ChevronDown className="mt-0.5 w-5 h-5 shrink-0 text-ink-faint transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="whitespace-pre-line px-4 pb-5 text-ink sm:px-5">{a.text}</p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

function HowItWorks({ isStudent }) {
  return (
    <details className="group border-t border-rule pt-2">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        How it works <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="max-w-[62ch] list-disc space-y-1.5 pl-5 pb-2 text-sm text-ink-muted">
        <li>Advice goes to three alumni whose college, job, company or city fits. Memories go to Chaps from your years, teams and clubs. If nobody answers in three days, we ask two more.</li>
        <li>Questions for students are open to every student here, and always public.</li>
        <li>Alumni can answer any question on this page. Students can answer the ones about Westlake.</li>
        <li>We spread questions out, so the same few people don't get them all.</li>
        <li>With “Remain anonymous” on, people see your class year, not your name. Members under 18 are always anonymous when they ask, and students always are when they answer. {isStudent ? 'Leave out anything that would give away who you are, and never share your phone number or address.' : 'Leave out anything that would give away who you are.'}</li>
        <li>You see each other's contact details only if you both agree to connect.</li>
      </ul>
    </details>
  );
}
