import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { transition } from './lib/motion';
import { supabase } from './utils/supabaseClient';
import WelcomeScreen from './components/WelcomeScreen';
import OnboardingFlow from './components/OnboardingFlow';
import MatchPage from './pages/MatchPage';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import AdminCRM from './pages/AdminCRM';
import IntroSplash from './components/IntroSplash';
import { Loader2 } from 'lucide-react';

// Cross-fade + slide between routes; exit is quick so back/forward stays
// snappy. The first route renders without an entrance: the intro splash covers
// the first load, and the page is visible at once. That is set on the route's
// own motion.div, not as AnimatePresence initial={false}: framer keeps that
// `initial: false` in the presence context for as long as the first route
// stays mounted, which silently skipped every entrance animation mounted
// inside it later (tab switches, reveals, bursts).
function AnimatedRoutes({ session }) {
  const location = useLocation();
  const [firstKey] = useState(location.key);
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

  useEffect(() => {
    // Slightly after the intro's own 2.6s CSS fade, so unmount is never the
    // thing the user is waiting on.
    const t = setTimeout(() => setShowIntro(false), 2800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    // 1. Use a real Supabase session if one exists; otherwise auto-enter locally.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session || ensureLocalSession());
      setLoading(false);
    });

    // 2. Listen to authentication changes (falls back to local session on sign-out).
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session || ensureLocalSession());
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-sunken panel">
        <Loader2 className="w-16 h-16 text-ink-faint animate-spin mb-6" />
        <h2 className="text-3xl font-semibold text-ink tracking-tight">Initializing Session...</h2>
      </div>
    );
  }

  // reducedMotion="user": with the OS setting on, framer-motion drops every
  // transform and layout animation app-wide (opacity still fades), and the
  // components that hide things before an entrance skip that state.
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative">
        {showIntro && <IntroSplash />}
        <BrowserRouter>
          <AnimatedRoutes session={session} />
        </BrowserRouter>
      </div>
    </MotionConfig>
  );
}

export default App;
