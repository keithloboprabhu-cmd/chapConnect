import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, MessageCircleQuestion, Send, X } from 'lucide-react';
import { canReceive, deliverMessage } from '../utils/messageRelayStore';
import { NO_PROFILE, SEND_FAILED, afterSending, beforeSending, sendLabel } from '../utils/messageCopy';
import Dialog from './ui/Dialog';
import SuccessCheck from './motion/SuccessCheck';
import { fadeUp, transition } from '../lib/motion';

/**
 * Compose a private message to an alum. What it says before and after follows
 * what really happens to the message (messageCopy.js). Two people can't use
 * it: students, who ask on the Ask page where they're shown by class year, and
 * anyone writing to a grad who's listed but has no account.
 *
 * Callers keep this mounted and toggle `isOpen`, so the dialog can animate
 * out. The last recipient is remembered for the length of that exit, after the
 * caller has already cleared it.
 */
export default function SendMessageModal({ isOpen, onClose, recipient, ...rest }) {
  const [shown, setShown] = useState(recipient || null);
  if (recipient && recipient !== shown) setShown(recipient);
  const r = recipient || shown;
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(isOpen && r)}
      onClose={onClose}
      labelledBy={titleId}
      closeOnOverlay={false}
      overlayClassName="bg-navy-950/70 backdrop-blur-xs"
      className="bg-surface border border-rule w-full max-w-lg p-6 sm:p-8 panel shadow-2xl relative max-h-[90vh] overflow-y-auto"
    >
      <Compose recipient={r} onClose={onClose} titleId={titleId} {...rest} />
    </Dialog>
  );
}

// Mounted fresh each time the dialog opens, so the draft always starts from
// the defaults the caller passes.
function Compose({ recipient, onClose, titleId, currentUser, senderName, asStudent = false, defaultSubject = '', defaultBody = '', onSent }) {
  const [subject, setSubject] = useState(defaultSubject || 'Hello from a fellow Chap');
  const [body, setBody] = useState(defaultBody || '');
  const [state, setState] = useState('open'); // open, sending, or deliverMessage's answer
  const [error, setError] = useState('');
  const [refused, setRefused] = useState(false); // the sender turned out to be a student

  const name = recipient.name || 'this Chap';
  const first = name.split(' ')[0];
  const role = recipient.career || recipient.current_position || recipient.role || recipient.primaryCareer;
  const done = state !== 'open' && state !== 'sending';
  const blocked = asStudent || refused ? 'student' : !canReceive(recipient) ? 'no-account' : '';

  const handleSend = async (e) => {
    e.preventDefault();
    if (state !== 'open') return;
    if (!body.trim()) { setError('Write something first.'); return; }
    setError('');
    setState('sending');
    try {
      const { result, record } = await deliverMessage({
        senderId: currentUser?.user?.id || 'local_user',
        senderName: senderName || currentUser?.user?.user_metadata?.full_name || currentUser?.name,
        recipient,
        subject,
        body,
      });
      setState(result);
      onSent?.(record);
    } catch (err) {
      console.error('[message]', err?.message);
      setState('open');
      if (err?.student) setRefused(true);
      else setError(err?.noProfile ? NO_PROFILE : SEND_FAILED);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-rule">
        <div className="min-w-0">
          <h2 id={titleId} className="font-heading text-2xl leading-tight text-ink">
            {blocked === 'student' ? `A question for ${name}` : `Message ${name}`}
          </h2>
          {role && role !== 'Professional' && <p className="text-sm text-ink-muted mt-1">{role}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon shrink-0">
          <X className="w-5 h-5" />
        </button>
      </div>

      {blocked === 'student' && (
        <div className="space-y-5 pt-5">
          <p className="text-ink">Students ask on the Ask page instead of writing to alumni directly. You’re shown by class year, not by name, and alumni answer there.</p>
          <Link to="/dashboard?tab=ask" onClick={onClose} className="btn btn-primary">
            <MessageCircleQuestion className="w-4 h-4" />
            <span>Go to Ask</span>
          </Link>
        </div>
      )}

      {blocked === 'no-account' && (
        <div className="space-y-5 pt-5">
          <p className="text-ink">{first} is listed as a Westlake grad but hasn’t joined ChapConnect, so there’s no way to reach them from here yet.</p>
          <a
            href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(name)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <span>Look for {first} on LinkedIn</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      )}

      {!blocked && (
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" variants={fadeUp} initial="hidden" animate="show" className="space-y-4 pt-6" role="status">
              {state === 'sent' && (
                <span className="grid h-12 w-12 place-items-center rounded-full bg-good/15 text-good">
                  <SuccessCheck size={28} delay={0.1} />
                </span>
              )}
              <h3 className="font-heading text-xl text-ink">{afterSending(state, name, first).title}</h3>
              <p className="text-ink-muted">{afterSending(state, name, first).text}</p>
              {/* The Send button this replaced had focus; hand it to Done. */}
              <button type="button" autoFocus onClick={onClose} className="btn btn-primary">Done</button>
            </motion.div>
          ) : (
            <motion.form key="compose" onSubmit={handleSend} noValidate className="space-y-4 pt-5" initial={false} exit={{ opacity: 0, y: -6, transition: transition.exit }}>
              <div>
                <label htmlFor="msg-subject" className="label">Subject</label>
                <input id="msg-subject" type="text" value={subject} onChange={(e) => setSubject(e.target.value)} readOnly={state === 'sending'} className="input" />
              </div>
              <div>
                <label htmlFor="msg-body" className="label">Message</label>
                <textarea
                  id="msg-body"
                  rows={7}
                  value={body}
                  onChange={(e) => { setBody(e.target.value); setError(''); }}
                  readOnly={state === 'sending'}
                  aria-describedby="msg-note msg-error"
                  aria-invalid={error && !body.trim() ? true : undefined}
                  placeholder="Say who you are and what you'd like to ask"
                  className="input leading-relaxed"
                />
              </div>
              <p id="msg-note" className="text-sm text-ink-muted">{beforeSending(first)}</p>
              <p id="msg-error" role="alert" className="text-sm font-semibold text-bad empty:hidden">{error}</p>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
                {/* aria-disabled, so the button keeps keyboard focus while it works. */}
                <button type="submit" aria-disabled={state === 'sending' || undefined} className="btn btn-primary">
                  <Send className="w-4 h-4" />
                  <span>{state === 'sending' ? 'One moment' : sendLabel(first)}</span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      )}
    </>
  );
}
