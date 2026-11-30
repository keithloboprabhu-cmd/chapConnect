import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Send, Lock, Mail } from 'lucide-react';
import { sendRelayMessage, obscureEmail, isContactUnlocked } from '../utils/messageRelayStore';
import Dialog from './ui/Dialog';
import SuccessCheck from './motion/SuccessCheck';
import DiamondBurst from './motion/DiamondBurst';
import { fadeUp, transition } from '../lib/motion';

/**
 * Compose and send a relayed message. Callers keep this mounted and toggle
 * `isOpen`, so the dialog can animate out. The last recipient is remembered
 * for the length of that exit, after the caller has already cleared it.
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
function Compose({ recipient, onClose, titleId, currentUser, defaultSubject = '', defaultBody = '', onSent }) {
  const [subject, setSubject] = useState(defaultSubject || 'Hello from a fellow Chap');
  const [body, setBody] = useState(defaultBody || '');
  const [isSent, setIsSent] = useState(false);

  const recipientId = recipient.id || recipient.sourceId || recipient.key || 'contact';
  const recipientName = recipient.name || 'Alumni Contact';
  const recipientRole = recipient.career || recipient.current_position || recipient.role || recipient.primaryCareer || 'Westlake Alum';
  const recipientEmail = recipient.email || recipient.contactInfo || '';
  const isUnlocked = currentUser?.user?.id ? isContactUnlocked(currentUser.user.id, recipientId) : false;
  const displayEmail = isUnlocked
    ? (recipientEmail || 'Unlocked Direct Contact')
    : (recipientEmail ? (recipient.obscuredEmail || obscureEmail(recipientEmail)) : 'chap-relay@chapconnect.org (Protected)');

  const senderName = currentUser?.user?.user_metadata?.full_name || currentUser?.name || 'A fellow Chap';
  const senderEmail = currentUser?.user?.email || currentUser?.email || 'chap@chapconnect.org';

  const handleSend = (e) => {
    e.preventDefault();
    if (!body.trim()) return;

    const senderId = currentUser?.user?.id || 'local_user';

    const sent = sendRelayMessage({
      senderId,
      senderName,
      senderEmail,
      recipientId,
      recipientName,
      recipientEmail,
      subject,
      body,
    });

    setIsSent(true);
    if (onSent) onSent(sent);
  };

  const handleResetAndClose = () => onClose();

  return (
    <>
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-rule">
            <div>
              <span className="text-sm font-semibold text-action-text">Message a Chap</span>
              <h2 id={titleId} className="text-2xl font-semibold text-ink tracking-tight mt-0.5">
                Message {recipientName}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">{recipientRole}</p>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              aria-label="Close"
              className="p-1 text-ink-faint hover:text-ink transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          {isSent ? (
            <motion.div
              key="sent"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="py-6 text-center space-y-4"
            >
              <div className="relative w-14 h-14 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <SuccessCheck size={32} delay={0.1} />
                <DiamondBurst delay={0.2} rx={52} ry={44} />
              </div>
              <h3 className="text-xl font-semibold text-ink">Message sent</h3>
              <p className="text-sm text-ink-muted max-w-sm mx-auto leading-relaxed">
                We emailed it to {recipientName} at <strong className="text-ink">{displayEmail}</strong>. Their reply comes straight to your inbox.
              </p>

              {/* Email Relay Receipt */}
              <div className="bg-sunken border border-rule p-4 text-xs text-left panel space-y-2 text-ink">
                <div className="font-semibold text-action-text flex items-center gap-1.5 text-xs">
                  <Mail className="w-3.5 h-3.5" />
                  <span>What they'll get</span>
                </div>
                <div className="space-y-1 font-mono text-[11px] text-ink-muted">
                  <div><strong>To:</strong> {recipientName} &lt;{displayEmail}&gt;</div>
                  <div><strong>Reply-To:</strong> {senderName} &lt;{senderEmail}&gt;</div>
                  <div><strong>Subject:</strong> {subject}</div>
                </div>
                <div className="pt-2 border-t border-rule text-xs text-ink-muted font-sans leading-relaxed">
                  When <strong>{recipientName}</strong> replies, it goes to <strong className="text-ink">{senderEmail}</strong>, and you'll see their email on their card.
                </div>
              </div>

              <div className="pt-2">
                {/* The Send button this replaced had focus; hand it to Done. */}
                <button
                  autoFocus
                  onClick={handleResetAndClose}
                  className="btn btn-primary w-full"
                >
                  Done
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="compose"
              onSubmit={handleSend}
              className="space-y-4 pt-4"
              initial={false}
              exit={{ opacity: 0, y: -6, transition: transition.exit }}
            >
              {/* Privacy Notice Box with Sender Reply-To */}
              <div className="bg-sunken border border-rule p-3.5 flex items-start gap-3 panel">
                <Lock className="w-4 h-4 text-action-text shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed text-ink-muted">
                  <div className="font-semibold text-ink flex items-center gap-2">
                    <span>Their email stays hidden:</span>
                    <span className="font-mono bg-surface border border-rule px-1.5 py-0.5 text-ink-faint rounded-xs">
                      {displayEmail}
                    </span>
                  </div>
                  <p className="mt-1">
                    We'll email them for you. Your email (<strong className="text-ink">{senderEmail}</strong>) goes with it, so they can reply from their own inbox.
                  </p>
                </div>
              </div>

              {/* Subject Field */}
              <div>
                <label htmlFor="msg-subject" className="label">
                  Subject
                </label>
                <input
                  id="msg-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. A question about UT engineering"
                  className="w-full px-3.5 py-2.5 text-sm bg-sunken border border-rule text-ink focus:outline-none focus:border-action panel rounded-slight"
                />
              </div>

              {/* Message Body Field */}
              <div>
                <label htmlFor="msg-body" className="label">
                  Message
                </label>
                <textarea
                  id="msg-body"
                  required
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Say who you are and what you'd like to ask"
                  className="w-full px-3.5 py-2.5 text-sm bg-sunken border border-rule text-ink focus:outline-none focus:border-action panel rounded-slight leading-relaxed"
                />
              </div>

              {/* Footer Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  <Send className="w-4 h-4" />
                  <span>Send message</span>
                </button>
              </div>
            </motion.form>
          )}
          </AnimatePresence>
    </>
  );
}
