import { supabase, usingSupabase } from './supabaseClient.js';

// Posts on a group's board. They live in Supabase's `group_posts` table (see
// supabase/group_posts_setup.sql) once it exists; until then, and offline,
// they stay in this browser's localStorage, like the app's other stores.

const K_POSTS = 'cc_group_posts_v1';
let _posts = [];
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
  return `gp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const fromRow = (r) => ({
  id: r.id,
  groupId: r.group_id,
  authorId: r.author_id,
  authorName: r.author_name || 'A Chap',
  authorYear: r.author_year || null,
  authorAvatar: r.author_avatar || '',
  body: r.body || '',
  createdAt: r.created_at,
});

export async function initGroupPosts() {
  if (_loaded) return _mode;
  try {
    const { data, error } = await supabase.from('group_posts').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    _posts = (data || []).map(fromRow);
    _mode = 'supabase';
  } catch (err) {
    // With the real database, a failed load is a failure, not a reason to use
    // this browser's copy instead.
    if (usingSupabase) {
      console.error('[groups] could not load posts', err?.message);
      _posts = [];
      _mode = 'supabase';
    } else {
      _posts = lread(K_POSTS, []);
      _mode = 'local';
    }
  }
  _loaded = true;
  return _mode;
}

/** A group's posts, newest first. */
export function groupPosts(groupId) {
  return _posts
    .filter(p => p.groupId === groupId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** How many posts each group has, by group id. */
export function postCounts() {
  const counts = {};
  for (const p of _posts) counts[p.groupId] = (counts[p.groupId] || 0) + 1;
  return counts;
}

export async function addGroupPost({ groupId, author, body }) {
  const record = {
    id: genId(),
    groupId,
    authorId: String(author?.id || ''),
    authorName: author?.name || 'A Chap',
    authorYear: author?.gradYear || null,
    authorAvatar: author?.avatar || '',
    body: String(body || '').trim(),
    createdAt: new Date().toISOString(),
  };
  if (_mode === 'supabase') {
    const { data, error } = await supabase.from('group_posts').insert({
      group_id: record.groupId,
      author_id: record.authorId,
      author_name: record.authorName,
      author_year: record.authorYear,
      author_avatar: record.authorAvatar,
      body: record.body,
    }).select().single();
    if (error) throw error;
    const saved = fromRow(data);
    _posts = [saved, ..._posts];
    return saved;
  }
  _posts = [record, ..._posts];
  lwrite(K_POSTS, _posts);
  return record;
}

export async function deleteGroupPost(id) {
  if (_mode === 'supabase') {
    const { error } = await supabase.from('group_posts').delete().eq('id', id);
    if (error) throw error;
  }
  _posts = _posts.filter(p => p.id !== id);
  if (_mode === 'local') lwrite(K_POSTS, _posts);
}
