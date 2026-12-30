import { messageMode } from './messageRelayStore';

// What we say before and after a message, for what will really happen to it
// (see deliverMessage). Kept in one place so Home and the message window can't
// drift apart, and so neither says "sent" before it is.

/** Under the message, before it goes. */
export function beforeSending(first, mode = messageMode) {
  if (mode === 'offline') return 'This copy of ChapConnect isn’t connected yet, so nothing is really sent.';
  if (mode === 'saved') return `Email isn’t on yet. We’ll save this, but ${first} won’t get it for now.`;
  return `It goes to ${first}’s email. Your address stays hidden unless ${first} replies.`;
}

export const sendLabel = (first, mode = messageMode) => (mode === 'saved' ? 'Save message' : `Email ${first}`);

/** The heading and line once deliverMessage has answered. */
export function afterSending(result, name, first) {
  switch (result) {
    case 'sent': return { title: `Sent to ${name}.`, text: `If ${first} replies, it comes to your email. There’s nothing else you need to do here.` };
    case 'saved': return { title: 'Saved, but not sent.', text: `ChapConnect can’t send email yet, so ${first} hasn’t seen it. Your message is saved with your account.` };
    default: return { title: 'Saved in this browser.', text: `This copy of ChapConnect isn’t connected yet, so nothing was sent to ${first}.` };
  }
}

/** One line on a card, for someone you've written to. */
export const pendingLine = (message) => (message?.status === 'sent' ? 'Sent. Waiting for a reply' : 'Message saved, not sent yet');

export const NO_PROFILE = 'Finish signing up first, then you can write to people. Your message is still here.';
export const SEND_FAILED = 'That didn’t go through. Your message is still here.';
