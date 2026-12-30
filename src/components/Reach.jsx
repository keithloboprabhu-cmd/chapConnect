import { CheckCircle2 } from 'lucide-react';
import RevealedContact from './RevealedContact';
import { firstName } from '../utils/introductions';
import { pendingLine } from '../utils/messageCopy';
import { getMessagesBetween, isContactUnlocked } from '../utils/messageRelayStore';

/**
 * How you can reach someone right now: a Message button, a note that you
 * already wrote, or their contact once they reply. Cards, profiles and group
 * lists all use it, so nobody is written to twice by accident.
 */
export default function Reach({ person: c, userId, onMessage, onTestReply, className = 'btn btn-secondary btn-sm', short = false }) {
  if (c.isRegisteredUser === false) return <p className="reach">Not on ChapConnect yet</p>;
  if (isContactUnlocked(userId, c.id)) {
    return (
      <p className="reach is-good"><CheckCircle2 aria-hidden="true" />
        <RevealedContact targetId={c.id} fallback={c.email}>
          {({ contact }) => <span className="min-w-0 break-words">{short ? 'Replied' : contact ? `Reach them at ${contact}` : 'They replied. Their contact is shared.'}</span>}
        </RevealedContact>
      </p>
    );
  }
  const sent = getMessagesBetween(userId, c.id).find((x) => x.senderId === userId && x.replyStatus === 'pending');
  if (sent) {
    return (
      <>
        <p className="reach">{short ? 'You wrote' : pendingLine(sent)}</p>
        {onTestReply && <button type="button" onClick={() => onTestReply(sent.id)} className="text-xs font-medium text-action-text hover:underline cursor-pointer">Test only: mark as replied</button>}
      </>
    );
  }
  if (!onMessage) return null;
  return (
    <button type="button" onClick={onMessage} className={`${className} max-w-full`} aria-label={`Message ${c.name}`}>
      <span className="truncate">{short ? 'Message' : `Message ${firstName(c.name)}`}</span>
    </button>
  );
}
