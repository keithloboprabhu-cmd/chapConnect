import { supabase } from './supabaseClient.js';

const K_BOARD = 'cc_message_board_posts_v1';
let _posts = [];
let _loaded = false;
let _mode = 'local';

// Made-up stories an earlier version saved in people's browsers.
const RETIRED = new Set(['post-mag-fall-26', 'post-spotlight-sarah', 'post-event-homecoming', 'post-milestone-mentors']);
const savedPosts = () => {
  const saved = lread(K_BOARD, []);
  return (Array.isArray(saved) ? saved : []).filter((p) => !RETIRED.has(p.id));
};

function lread(k, f) {
  try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; }
}
function lwrite(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
}

function genId() {
  try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch { /* ignore */ }
  return `board-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function initMessageBoard() {
  if (_loaded) return _mode;
  try {
    const { data, error } = await supabase.from('board_posts').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    _mode = 'supabase';
    _posts = (data || []).filter(r => !RETIRED.has(r.id)).map(r => ({
          id: r.id,
          title: r.title,
          category: r.category || 'Alumni Magazine',
          summary: r.summary || '',
          content: r.content || '',
          author: r.author || 'Admin',
          date: r.date || new Date(r.created_at).toLocaleDateString(),
          linkUrl: r.link_url || '',
          imageUrl: r.image_url || '',
          pinned: !!r.pinned,
          createdAt: r.created_at,
        }));
  } catch {
    _mode = 'local';
    _posts = savedPosts();
  }
  _loaded = true;
  return _mode;
}

export function getBoardPosts() {
  if (!_loaded) _posts = savedPosts();
  return _posts.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
}

export function addBoardPost(post) {
  const id = genId();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const record = {
    id,
    title: post.title || 'Alumni Update',
    category: post.category || 'Alumni Magazine',
    summary: post.summary || '',
    content: post.content || '',
    author: post.author || 'Admin',
    date: dateStr,
    linkUrl: post.linkUrl || '',
    imageUrl: post.imageUrl || '',
    pinned: !!post.pinned,
    createdAt: now.toISOString(),
  };

  _posts.unshift(record);

  if (_mode === 'supabase') {
    supabase.from('board_posts').insert([{
      id: record.id,
      title: record.title,
      category: record.category,
      summary: record.summary,
      content: record.content,
      author: record.author,
      date: record.date,
      link_url: record.linkUrl,
      image_url: record.imageUrl,
      pinned: record.pinned,
    }]).then(({ error }) => {
      if (error) console.error('[board] Failed to persist post to Supabase:', error);
    });
  } else {
    lwrite(K_BOARD, _posts);
  }

  return record;
}

export function updateBoardPost(id, updates) {
  const index = _posts.findIndex(p => p.id === id);
  if (index === -1) return null;

  _posts[index] = { ..._posts[index], ...updates };

  if (_mode === 'supabase') {
    supabase.from('board_posts').update({
      title: _posts[index].title,
      category: _posts[index].category,
      summary: _posts[index].summary,
      content: _posts[index].content,
      author: _posts[index].author,
      link_url: _posts[index].linkUrl,
      pinned: _posts[index].pinned,
    }).eq('id', id).then(({ error }) => {
      if (error) console.error('[board] Failed to update post in Supabase:', error);
    });
  } else {
    lwrite(K_BOARD, _posts);
  }

  return _posts[index];
}

export function deleteBoardPost(id) {
  _posts = _posts.filter(p => p.id !== id);
  if (_mode === 'supabase') {
    supabase.from('board_posts').delete().eq('id', id).then(({ error }) => {
      if (error) console.error('[board] Failed to delete post in Supabase:', error);
    });
  } else {
    lwrite(K_BOARD, _posts);
  }
}
