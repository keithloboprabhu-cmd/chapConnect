import { useEffect, useRef, useState } from 'react';
import { askQuestion, askerLabel, initAskChap } from '../../utils/askChapStore';
import { deliverMessage, messageMode } from '../../utils/messageRelayStore';
import { SEND_FAILED, afterSending, beforeSending, sendLabel } from '../../utils/messageCopy';
import { revealsAsker } from '../../utils/introductions';
import ClassBadge from '../ClassBadge';
import BridgeScene from './BridgeScene';

const jobOf = (p) => {
  const role = p.primaryCareer && p.primaryCareer !== 'Professional' ? p.primaryCareer : '';
  const work = [role, p.company && !role.toLowerCase().includes(p.company.toLowerCase()) ? p.company : ''].filter(Boolean).join(', ');
  return [work, p.location].filter(Boolean).join('. ');
};
// Their own words, quoted once.
const quoted = (s) => `“${String(s).trim().replace(/^["“]+|["”]+$/g, '')}”`;

/**
 * One introduction at a time: who, why, and a first message to change and
 * send. "Someone else" moves on without losing what was typed. Either ending,
 * sending or "Not now", is a finished visit: nothing asks them to come back.
 *
 * With `ask`, the message is a public question on the Ask page instead: that's
 * how students and anyone under 18 reach alumni here.
 */
export default function Introductions({ me, list: picked, ask, isStudent, profile, userId, active, listed, onSent, onOpenAsk }) {
  // Kept as they were when this opened: the drafts below belong to these people.
  const [list] = useState(picked);
  const [at, setAt] = useState(0);
  const [resting, setResting] = useState(false); // pressed "Not now", which is a fine way to finish
  // One per person, so a draft survives "Someone else". status: open, sending,
  // or what deliverMessage answered.
  const [notes, setNotes] = useState(() => list.map((x) => ({ draft: x.draft, status: 'open', err: '' })));
  const [live, setLive] = useState('');
  const [more, setMore] = useState(false);

  const x = list[at];
  const { person, first } = x;
  const note = notes[at];
  const busy = note.status === 'sending';
  const sent = !busy && note.status !== 'open';
  const over = sent || resting;
  const last = at === list.length - 1;
  const signature = ask ? askerLabel(profile, isStudent, false) : [me.name, me.gradYear && `class of ${me.gradYear}`].filter(Boolean).join(', ');

  const msg = useRef(null);
  const rest = useRef(null);
  const heading = useRef(null);
  const nameRef = useRef(null);
  const tell = useRef(null);
  // Send and "Someone else" trade places when a message goes and when the next
  // person appears, so a double click could press both. For half a second
  // after either, the button that just arrived waits.
  const holdNext = useRef(0);
  const holdSend = useRef(0);
  const HOLD = 500;

  const patch = (i, change) => setNotes((all) => all.map((n, k) => (k === i ? { ...n, ...change } : n)));

  // Whether there's more of the message to scroll to.
  const measure = () => {
    const el = msg.current;
    if (!el) return;
    if (rest.current) rest.current.scrollTop = el.scrollTop;
    setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
  };
  useEffect(() => {
    measure();
    if (!msg.current) return undefined;
    const seen = new ResizeObserver(measure);
    seen.observe(msg.current);
    return () => seen.disconnect();
  }, [at, over, note.draft]);

  // The result takes the message's place, so focus goes there rather than
  // being dropped with the button that had it.
  const [endings, setEndings] = useState(0);
  useEffect(() => {
    if (!endings) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest('.done')?.scrollIntoView({ block: 'nearest' });
  }, [endings]);
  const end = () => { holdNext.current = performance.now() + HOLD; setEndings((n) => n + 1); };

  const show = (i) => {
    if (msg.current) msg.current.scrollTop = 0;
    setAt(i);
    holdSend.current = performance.now() + HOLD;
    const p = list[i];
    setLive(`Now showing ${p.person.name}${p.person.gradYear ? `, class of ${p.person.gradYear}` : ''}. ${p.why}${i === list.length - 1 && list.length > 1 ? ` ${p.first} is the last of your ${list.length} introductions.` : ''}`);
  };
  const next = () => {
    if (busy || performance.now() < holdNext.current) return;
    if (!last) { show(at + 1); return; }
    setResting(true);
    end();
  };
  const back = () => {
    if (busy || performance.now() < holdNext.current) return;
    if (resting) {
      setResting(false);
      holdSend.current = performance.now() + HOLD;
      requestAnimationFrame(() => (msg.current || heading.current)?.focus({ preventScroll: true }));
      return;
    }
    show(at - 1);
    if (at - 1 === 0) requestAnimationFrame(() => nameRef.current?.focus({ preventScroll: true })); // this button is gone at the first person
  };

  const send = async () => {
    if (note.status !== 'open' || performance.now() < holdSend.current) return;
    const text = note.draft.trim();
    const fix = !text ? 'Write something first.'
      : ask && revealsAsker(text, profile?.name, x.draft) ? 'Take out your name and any email, phone number or username, then try again.' : '';
    if (fix) {
      patch(at, { err: '' }); // cleared first, so the same error is read out again
      requestAnimationFrame(() => { patch(at, { err: fix }); msg.current?.focus({ preventScroll: true }); tell.current?.scrollIntoView({ block: 'nearest' }); });
      return;
    }
    const i = at;
    patch(i, { status: 'sending', err: '' });
    setLive('One moment');
    try {
      let result = 'asked';
      if (ask) {
        await initAskChap();
        const q = await askQuestion({ asker: profile, question: text, tags: {}, candidates: [person], isStudent, share: true, named: false });
        // Someone who already has several questions waiting isn't sent another.
        if (!q.routedTo.includes(person.id)) result = 'posted';
      } else {
        ({ result } = await deliverMessage({ senderId: userId, senderName: me.name, recipient: person, subject: `${me.name}, from Westlake`, body: `${text}\n\n${signature}` }));
      }
      patch(i, { status: result });
      setLive('');
      end();
      onSent?.();
    } catch (e) {
      console.error('[home] message not saved', e?.message);
      setLive('');
      patch(i, { status: 'open', err: SEND_FAILED });
      requestAnimationFrame(() => tell.current?.scrollIntoView({ block: 'nearest' }));
    }
  };

  const ending = resting
    ? { title: 'No rush.', text: ask ? 'You can ask a question any time on the Ask page.' : listed ? 'You’re in Find, so other Chaps can look you up. There’s nothing else you need to do here.' : 'You can write to someone any time. To be listed in Find, open You and save your profile.' }
    : ask
      ? { title: 'Your question is on the Ask page.', text: messageMode === 'offline'
        ? 'Answers show up there. This copy of ChapConnect isn’t connected yet, so nobody else can see it.'
        : `${note.status === 'posted' ? 'Any alum here can answer it.' : `It’s waiting there for ${first}, and other alumni can answer it too.`} Answers show up on the same page.` }
      : afterSending(note.status, person.name, first);

  const telling = (
    <div className="tell" ref={tell}>
      {/* Something to fix takes the line's place; a failed send goes under it, because the next press tries again. */}
      {(!note.err || note.err === SEND_FAILED) && (
        <p id="home-note">{ask ? 'It goes on the Ask page without your name. Every member can read it.' : beforeSending(first)}</p>
      )}
      <p id="home-err" className="err" role="alert">{note.err}</p>
    </div>
  );

  return (
    <>
      <BridgeScene
        me={{ id: me.id, name: me.name, year: me.gradYear }}
        them={{ id: x.id, name: person.name, year: person.gradYear }}
        signs={x.signs}
        crossed={sent && note.status !== 'saved' && note.status !== 'offline'}
        active={active}
      />
      <section className={`in ${over ? '' : 'writing'}`} aria-labelledby="home-name">
        <div className="who">
          <h1 id="home-name" ref={nameRef} tabIndex={-1} className={person.name.length > 20 ? 'long' : undefined}>{person.name}</h1>
          <p className="job"><ClassBadge year={person.gradYear} /><span className="sr-only">. </span>{jobOf(person)}</p>
          {person.highlight && <p className="line"><span className="sr-only">In their own words: </span>{quoted(person.highlight)}</p>}
          <p className="why">{x.why}</p>
        </div>

        <div className={`say ${ask ? 'ask' : ''}`}>
          {over ? (
            <div className="done">
              <h2 ref={heading} tabIndex={-1}>{ending.title}</h2>
              <p>{ending.text}</p>
            </div>
          ) : (
            <div className="write">
              <label htmlFor="home-msg"><span className="sr-only">{`Your ${ask ? 'question for' : 'message to'} ${first}. `}</span>We started this for you. Change anything.</label>
              {/* Clicking anywhere in the box puts the cursor in the message; the textarea itself is the control. */}
              <div className={`box ${busy ? 'busy' : ''}`} onClick={(e) => { if (e.target !== msg.current) msg.current?.focus(); }}>
                <div className={`edit ${more ? 'more' : ''}`}>
                  <textarea
                    id="home-msg"
                    ref={msg}
                    value={note.draft}
                    maxLength={2000}
                    readOnly={busy}
                    aria-invalid={note.err && note.err !== SEND_FAILED ? true : undefined}
                    aria-describedby="home-signed home-note home-err"
                    onScroll={measure}
                    // Arriving by keyboard starts at the end of our draft, where the waiting
                    // cursor is drawn. A click still lands where it was clicked.
                    onFocus={(e) => { if (note.draft === x.draft) e.target.setSelectionRange(x.draft.length, x.draft.length); }}
                    onChange={(e) => patch(at, { draft: e.target.value, err: '' })}
                  />
                  {note.draft === x.draft && <div ref={rest} className="rest" aria-hidden="true">{x.draft}<i /></div>}
                </div>
                <p className="signed" id="home-signed">{signature}</p>
              </div>
            </div>
          )}

          {ask && !over && telling}
          <div className="go">
            {/* aria-disabled rather than disabled, so the button keeps keyboard focus while it works. */}
            {!over && <button type="button" onClick={send} aria-disabled={busy || undefined} className="btn btn-primary">{busy ? 'One moment' : ask ? `Ask ${first}` : sendLabel(first)}</button>}
            {!resting && !(sent && last) && (
              <button type="button" onClick={next} aria-disabled={busy || undefined} className="quiet">
                {sent ? (ask ? 'Ask someone else' : 'Write to someone else') : last ? 'Not now' : 'Someone else'}
              </button>
            )}
            {(resting || at > 0) && (
              <button type="button" onClick={back} aria-disabled={busy || undefined} aria-label={`Back to ${resting ? first : list[at - 1].first}`} className="quiet">
                {resting ? `Back to ${first}` : 'Back'}
              </button>
            )}
            {ask && over && <button type="button" onClick={onOpenAsk} className="quiet">Open the Ask page</button>}
          </div>
          {!ask && !over && telling}
        </div>
      </section>
      <p className="sr-only" aria-live="polite">{live}</p>
    </>
  );
}
