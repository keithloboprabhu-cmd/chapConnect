import { createClient } from '@supabase/supabase-js';
import { offlineClient } from './offlineSupabase';
import { isStudentProfile } from './studentPrivacy';

const supabaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) || '';
const supabaseAnonKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn("[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — running offline. Data stays in localStorage; add a .env and restart the dev server to connect.");
}

// The demo sign-in is gone. A browser that was still in it goes back to the
// guest it had before, or to the welcome page.
if (typeof localStorage !== 'undefined' && localStorage.getItem('cc_demo') === '1') {
  const before = localStorage.getItem('cc_demo_prev_user');
  if (before) localStorage.setItem('mock_user_id', before);
  else localStorage.removeItem('mock_user_id');
  localStorage.removeItem('cc_demo');
  localStorage.removeItem('cc_demo_prev_user');
}

export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : offlineClient;

// True when talking to the real database. The server-side checks (see
// supabase/security_1_functions.sql) only exist there; offline,
// everything stays in this browser.
export const usingSupabase = supabase !== offlineClient;

/** Whether this browser's account is an anonymous one (no Google sign-in). */
export const isAnonymousSession = (session) => !!session?.user?.is_anonymous;

// PostgREST caps a plain select() at 1000 rows and gives no indication it
// truncated — so a 1151-row table silently returns 1000. Page through with
// .range() whenever a query could exceed that.
export async function selectAll(table, columns, refine) {
  const PAGE = 1000;
  const out = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select(columns).range(from, from + PAGE - 1);
    if (refine) q = refine(q);
    const { data, error } = await q;
    if (error) return { data: out, error };
    out.push(...(data || []));
    if (!data || data.length < PAGE) break;
  }
  return { data: out, error: null };
}

const listed = (r) => r.post_grad_school === 'ALUMNI_METADATA' && !isStudentProfile(r);

/**
 * Every member profile other people may see, for the directory and matching.
 * Students are never among them; directory_profiles() leaves them out on the
 * server, and they're dropped again here for the offline store.
 * With the real database this goes through directory_profiles(), which leaves
 * out email, mailing address and private details; other members' rows can't
 * be read directly once security_2_lockdown.sql has run. Rows are filtered to
 * alumni-metadata profiles, as the old direct query was.
 */
export async function directoryProfiles(columns) {
  if (usingSupabase) {
    const { data, error } = await supabase.rpc('directory_profiles');
    if (!error) {
      return { data: (Array.isArray(data) ? data : []).filter(listed), error: null };
    }
    console.warn('[directory] directory_profiles() unavailable; run supabase/security_1_functions.sql.', error.message);
  }
  // The check for students needs these two columns, whatever the caller asked for.
  const safe = [...new Set([...columns.split(','), 'flow_type', 'post_grad_program'].map((c) => c.trim()))]
    .filter((c) => c !== 'email' && c !== 'mailing_address').join(', ');
  const res = await selectAll('user_profiles', safe, (q) => {
    const alumni = q.eq('post_grad_school', 'ALUMNI_METADATA');
    // Ask the server to leave under-18s and unfinished classes out, so they
    // aren't downloaded at all. The check below still runs on what comes back.
    return usingSupabase
      ? alumni.lte('grad_year', new Date().getFullYear()).not('post_grad_program', 'like', '%"ageBand":"13-17"%')
      : alumni;
  });
  return { ...res, data: res.data.filter(listed) };
}

// End the Google session and drop the local guest identity, then hard-reload to
// the welcome screen. The reload matters: App.jsx builds a fresh guest session
// on boot, and that is what flips the welcome screen back to a generic
// "Continue with Google" instead of still naming the account that just left.
export async function signOutToWelcome() {
  try {
    await supabase.auth.signOut();
  } catch (e) {
    console.error('[auth] sign-out failed, clearing local state anyway', e);
  }
  // Without this the guest fallback would reuse the same id and keep resolving
  // to the profile the user just signed out of.
  localStorage.removeItem('mock_user_id');
  sessionStorage.removeItem('cc_oauth_return');
  window.location.href = '/';
}
