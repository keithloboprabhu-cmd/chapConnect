import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { transition } from './lib/motion';
import { supabase, usingSupabase } from './utils/supabaseClient';
import ErrorBoundary from './components/ErrorBoundary';
import WelcomeScreen from './components/WelcomeScreen';
import OnboardingFlow from './components/OnboardingFlow';
import MatchPage from './pages/MatchPage';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import AdminCRM from './pages/AdminCRM';
import LegalPage from './pages/LegalPage';
import IntroSplash from './components/IntroSplash';
import { Loader2 } from 'lucide-react';
import LegalLinks from './components/LegalLinks';

// Cross-fade + slide between routes; exit is quick so back/forward stays
// snappy. The first route renders without an entrance: the intro splash covers
// the first load, and the page is visible at once. That is set on the route's
// own motion.div, not as AnimatePresence initial={false}: framer keeps that
// `initial: false` in the presence context for as long as the first route
// stays mounted, which silently skipped every entrance animation mounted
// inside it later (tab switches, reveals, bursts).
// Pages anyone can read without an account. Everywhere else needs a session,
// so with the real database a visitor who hasn't signed in with Google gets an
// anonymous account the first time they go past these pages.
const PUBLIC_PATHS = ['/', '/privacy', '/terms'];

function AnimatedRoutes({ session, ensureSession, authError }) {
  const location = useLocation();
  const [firstKey] = useState(location.key);
  const needsSession = !PUBLIC_PATHS.includes(location.pathname);
  useEffect(() => {
    if (needsSession && !session) ensureSession();
  }, [needsSession, session, ensureSession]);

  if (needsSession && !session) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-canvas p-6">
        <div className="grid flex-1 place-items-center" role={authError ? 'alert' : 'status'}>
        {authError ? (
          <div className="max-w-md text-center">
            <h1 className="font-heading text-3xl text-ink">Couldn't start your session</h1>
            <p className="mt-3 text-ink-muted">ChapConnect couldn't create your account just now. Try again in a minute, or continue with Google.</p>
            <p className="mt-2 text-sm text-ink-faint">{authError}</p>
            <button type="button" onClick={() => window.location.assign('/')} className="btn btn-primary mt-6">Back to the start</button>
          </div>
        ) : (
          <Loader2 className="w-10 h-10 text-ink-faint animate-spin" aria-label="Starting your session" />
        )}
        </div>
        <LegalLinks />
      </div>
    );
  }
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={location.key === firstKey ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: transition.base }}
        exit={{ opacity: 0, y: -8, transition: transition.exit }}
      >
        <Routes location={location}>
          <Route path="/" element={<WelcomeScreen session={session} />} />
          <Route path="/onboarding" element={<OnboardingFlow session={session} />} />
          <Route path="/match" element={<MatchPage session={session} />} />
          <Route path="/dashboard" element={<Dashboard session={session} />} />
          <Route path="/directory" element={<Directory session={session} />} />
          <Route path="/admin" element={<AdminCRM session={session} />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

// Build (or reuse) a stable local session so the app opens straight into the
// experience without a login wall. The id is a valid UUID persisted per device
// so it stays consistent with the Supabase user_id columns.
function ensureLocalSession() {
  let localId = localStorage.getItem('mock_user_id');
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!localId || !uuidRegex.test(localId)) {
    localId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    localStorage.setItem('mock_user_id', localId);
  }

  return {
    user: {
      id: localId,
      email: `chap.${localId.substring(0, 8)}@chapconnect.local`,
      user_metadata: { full_name: '' }
    }
  };
}

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showIntro, setShowIntro] = useState(true);

  // The splash times itself (its fade's animationend, with a fallback timer)
  // from when it mounts, which is after the session check.
  const endIntro = useCallback(() => setShowIntro(false), []);

  // With the real database, a visitor who hasn't signed in with Google gets an
  // anonymous Supabase account, so every row they write belongs to a real
  // account the database can check (see supabase/SECURITY.md). If that fails
  // the app says so: a made-up browser id would be refused on every write.
  const [authError, setAuthError] = useState('');
  const signingIn = useRef(false);
  const ensureSession = useCallback(async () => {
    if (!usingSupabase || signingIn.current) return;
    signingIn.current = true;
    const { data, error } = await supabase.auth.signInAnonymously();
    signingIn.current = false;
    if (error || !data?.session) {
      setAuthError(error?.message || 'No session was returned.');
      return;
    }
    setSession(data.session);
  }, []);

  useEffect(() => {
    // 1. Use a real Supabase session if one exists; otherwise auto-enter locally.
    // Offline, everyone gets a browser-only id. With the real database, an
    // existing session is used; otherwise the anonymous account is created
    // only when the visitor goes past the public pages (ensureSession).
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session || (usingSupabase ? null : ensureLocalSession()));
      setLoading(false);
    });

    // 2. Listen to authentication changes. Signing out ends the session; the
    // sign-out path reloads the page, which signs in afresh.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // reducedMotion="user": with the OS setting on, framer-motion drops every
  // transform and layout animation app-wide (opacity still fades), and the
  // components that hide things before an entrance skip that state.
  // The splash sits at the same place in the tree whether or not the session
  // check has finished, so it is the first thing painted and never restarts.
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative">
        {showIntro && <IntroSplash onDone={endIntro} />}
        {loading ? (
          <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-sunken panel">
            <Loader2 className="w-16 h-16 text-ink-faint animate-spin mb-6" />
            <h2 className="text-3xl font-semibold text-ink tracking-tight">Initializing Session...</h2>
            <LegalLinks className="mt-8" />
          </div>
        ) : (
          <ErrorBoundary>
    <BrowserRouter>
            <AnimatedRoutes session={session} ensureSession={ensureSession} authError={authError} />
          </BrowserRouter>
    </ErrorBoundary>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
