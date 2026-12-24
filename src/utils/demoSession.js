// TEMPORARY demo sign-in, for looking around the app without onboarding.
// Remove before launch (the button on WelcomeScreen and the check in
// supabaseClient).
//
// It never touches the real database: it switches this browser to the offline
// store (localStorage), gives the guest a finished profile and fills the
// directory with made-up Chaps. Signing out leaves demo mode.

import { makeDemoAlumni } from './demoAlumni.js';

export const DEMO_KEY = 'cc_demo';
const ROWS = 'cc_offline_user_profiles';
export const PREV_KEY = 'cc_demo_prev_user';
const DEMO_USER_ID = '00000000-0000-4000-8000-00000000de70';

export function startDemo() {
  let rows;
  try { rows = JSON.parse(localStorage.getItem(ROWS) || '[]'); } catch { rows = []; }

  // The demo is its own guest, so an offline profile already in this browser
  // is left alone; signing out of the demo switches back to it.
  const me = DEMO_USER_ID;
  const current = localStorage.getItem('mock_user_id');
  if (current && current !== me) localStorage.setItem(PREV_KEY, current);
  localStorage.setItem('mock_user_id', me);

  // A fresh set of made-up Chaps, unless some are already there.
  if (!rows.some((r) => String(r.user_id || '').startsWith('demo-'))) rows.push(...makeDemoAlumni(40));

  // The demo profile: an alum of the class of 2016 at UT, so the directory
  // has people to rank against.
  rows = rows.filter((r) => r.user_id !== me);
  const meta = {
    undergradCollege: 'University of Texas at Austin',
    undergradMajor: 'Economics',
    company: 'Dell Technologies',
    industry: 'software',
    location: 'Austin, TX',
    jobs: [{ company: 'Dell Technologies', role: 'Product manager', industry: 'software', location: 'Austin, TX', current: true }],
    openTo: ['career', 'college'],
    contactConsent: true,
    newsletterConsent: true,
    westlakeHighlight: 'Being the lead in the spring musical',
    avatar: 'red:scholar',
  };
  rows.push({
    id: crypto.randomUUID(),
    user_id: me,
    created_at: new Date().toISOString(),
    name: 'Alex Rivera',
    email: 'alex.demo@example.com',
    grad_year: 2016,
    college: 'University of Texas at Austin',
    major: 'Economics',
    career: 'Product manager',
    company: 'Dell Technologies',
    location: 'Austin, TX',
    flow_type: 'post_college',
    high_school_activities: ['Theatre', 'Soccer'],
    favorite_classes: ['AP Calculus BC', 'Economics'],
    post_grad_school: 'ALUMNI_METADATA',
    post_grad_program: JSON.stringify(meta),
  });
  localStorage.setItem(ROWS, JSON.stringify(rows));
  localStorage.setItem(DEMO_KEY, '1');
  // A full reload, so the app boots on the offline store.
  window.location.href = '/dashboard';
}
