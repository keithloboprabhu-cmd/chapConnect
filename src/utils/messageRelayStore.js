import { supabase, usingSupabase } from './supabaseClient.js';
import { isStudentProfile } from './studentPrivacy.js';

// Private messages between alumni. They're read in email, never here: there is
// no inbox. No email service is connected yet, so a message can only be saved.
// Everything on screen follows deliverMessage()'s answer, and nothing may say
// "sent" unless the answer is 'sent'.

const K_MESSAGES = 'cc_relay_messages_v1';
let _messages = [];
let _loaded = false;
let _mode = 'local';

function lread(k, f) {
  try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; }
}
function lwrite(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
}

function genId() {
  try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch { /* ignore */ }
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** 'offline' (no database), 'saved' (no email service yet) or 'email'. */
export const messageMode = !usingSupabase ? 'offline'
  : import.meta.env?.VITE_EMAIL_ON === '1' ? 'email' : 'saved';

// The directory page prefixes a profile's id with "a-".
const profileId = (id) => String(id).replace(/^a-/, '');

/** Whether there's an account to write to. The imported alumni list has none. */
export const canReceive = (person = {}) => person.isRegisteredUser !== false && !/^m-/.test(String(person.id || ''));

export async function initMessageRelay() {
  if (_loaded) return _mode;
  if (!usingSupabase) {
    _messages = lread(K_MESSAGES, []);
    _loaded = true;
    return _mode;
  }
  try {
    const { data, error } = await supabase.from('relay_messages').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    _mode = 'supabase';
    _messages = (data || []).map(r => ({
      id: r.id,
      senderId: r.sender_id,
      senderName: r.sender_name,
      recipientId: r.recipient_id,
      recipientName: r.recipient_name,
      subject: r.subject,
      body: r.body,
      status: r.status === 'sent' ? 'sent' : 'queued',
      replyStatus: r.reply_status || 'pending',
      replyText: r.reply_text || '',
      repliedAt: r.replied_at || null,
      createdAt: r.created_at,
    }));
  } catch (err) {
    // A failed load is a failure, not a reason to use this browser's copy.
    console.error('[relay] could not load messages', err?.message);
    _mode = 'supabase';
    _messages = [];
  }
  _loaded = true;
  return _mode;
}

export function getAllMessages() {
  if (!_loaded) {
    _messages = lread(K_MESSAGES, []);
  }
  return _messages.slice();
}

export function getMessagesForUser(userId) {
  const all = getAllMessages();
  return all.filter(m => m.senderId === userId || m.recipientId === userId);
}

export function getMessagesBetween(userId, contactId) {
  const all = getAllMessages();
  contactId = profileId(contactId);
  return all.filter(m => 
    (m.senderId === userId && String(m.recipientId) === String(contactId)) ||
    (String(m.senderId) === String(contactId) && m.recipientId === userId)
  );
}

/**
 * Checks whether full contact access has been unlocked.
 * A contact is unlocked if the recipient has replied to an outreach message.
 */
export function isContactUnlocked(userId, contactId) {
  const msgs = getMessagesBetween(userId, contactId);
  return msgs.some(m => m.replyStatus === 'replied');
}

/**
 * Hands a message over, and answers with what really happened:
 *   'sent'   the server says it was emailed
 *   'saved'  it's in the database, but nobody has been emailed
 *   'offline'  it's only in this browser
 * Throws if it couldn't be saved, so the caller can keep the draft. A student's
 * message is refused here, whichever button it came from (`error.student`),
 * and again by the database.
 */
export async function deliverMessage({ senderId, senderName, recipient, subject, body }) {
  if (!canReceive(recipient)) throw new Error('No account to write to');
  await initMessageRelay();
  // The admin page writes as the signed-in admin; the database knows nobody else.
  if (senderId === 'admin_user' && usingSupabase) senderId = (await supabase.auth.getSession()).data.session?.user?.id;
  const { data: me, error: meError } = await supabase.from('user_profiles')
    .select('flow_type, grad_year, post_grad_program').eq('user_id', senderId).limit(1).maybeSingle();
  if (meError) throw new Error(meError.message);
  // Without a profile we can't tell whether they're a student.
  if (!me && senderId !== 'admin_user') throw Object.assign(new Error('No profile'), { noProfile: true });
  if (isStudentProfile(me)) throw Object.assign(new Error('Students ask on the Ask page'), { student: true });
  const record = {
    id: genId(),
    senderId,
    senderName: senderName || 'A fellow Chap',
    recipientId: profileId(recipient.id),
    recipientName: recipient.name || 'A fellow Chap',
    subject: subject || 'Hello from a fellow Chap',
    body: String(body || '').trim(),
    status: 'queued',
    replyStatus: 'pending',
    replyText: '',
    repliedAt: null,
    createdAt: new Date().toISOString(),
  };
  if (usingSupabase) {
    const { data, error } = await supabase.from('relay_messages').insert([{
      id: record.id,
      sender_id: record.senderId,
      sender_name: record.senderName,
      // No email addresses in the row: contact_for() decides who sees them.
      recipient_id: record.recipientId,
      recipient_name: record.recipientName,
      subject: record.subject,
      body: record.body,
      status: record.status,
      reply_status: record.replyStatus,
      created_at: record.createdAt,
    }]).select('status').single();
    if (error) throw new Error(error.message);
    if (data?.status === 'sent') record.status = 'sent';
    _messages.unshift(record);
    return { result: record.status === 'sent' ? 'sent' : 'saved', record };
  }
  // localStorage can refuse (private browsing, full): that's a failure too.
  localStorage.setItem(K_MESSAGES, JSON.stringify([record, ..._messages]));
  _messages.unshift(record);
  return { result: messageMode, record };
}

/** Ids of everyone this member has already written to. */
export const writtenTo = (userId) => new Set(getAllMessages().filter(m => m.senderId === userId).map(m => String(m.recipientId)));

/**
 * Marks a message as replied (simulating an email response or handling a webhook).
 * This permanently unlocks direct contact exchange between the two users.
 */
export function recordReply(messageId, replyText = "Hi! Great to connect. Looking forward to chatting!") {
  const msg = _messages.find(m => m.id === messageId);
  if (!msg) return null;

  msg.replyStatus = 'replied';
  msg.replyText = replyText;
  msg.repliedAt = new Date().toISOString();

  if (_mode === 'supabase') {
    // Only the recipient can mark a message replied; the server checks.
    supabase.rpc('reply_to_message', { p_id: messageId, p_text: replyText }).then(({ error }) => {
      if (error) console.error('[relay] Failed to record reply in Supabase:', error);
    });
  } else {
    lwrite(K_MESSAGES, _messages);
  }

  return msg;
}
