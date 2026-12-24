import React, { useEffect, useState, useRef } from 'react';
import { useLocation, Navigate, Link, useNavigate } from 'react-router-dom';
import { findBestMatch } from '../utils/matchingEngine';
import { checkLimit, recordMatch } from '../utils/rateLimiter';
import { supabase } from '../utils/supabaseClient';
import MatchCard from '../components/MatchCard';
import OutreachMessage from '../components/OutreachMessage';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ease, transition as tr } from '../lib/motion';
import { ArrowLeft } from 'lucide-react';
import ThemeControls from '../components/ui/ThemeControls';
import { PosterArt, JacketStripe, HillsFooter } from '../components/hills';
import LegalLinks from '../components/LegalLinks';
import { BridgeMark } from '../components/hills/motifs';
import ChapAvatar from '../components/ChapAvatar';
import TrailLoader from '../components/motion/TrailLoader';
import DiamondBurst from '../components/motion/DiamondBurst';

// What the wait is doing, one line per step. The trail loader puts a blaze on
// the hill for each.
const LOADING_STEPS = [
  "Looking through Westlake alumni…",
  "Comparing colleges, majors and careers…",
  "Picking the Chap whose path fits yours…",
  "Writing a first message you can edit…"
];

// You and your match on either bank with the bridge between them: the one
// illustration on Match (the Pennybacker's arch, drawn plain), and the only
// place both Chaps appear together. Your Chap is drawn from the same seed the
// dashboard uses, so it is the same bird.
function MatchBridge({ profile, mentor, seed }) {
  let avatar = '';
  const raw = String(profile?.postGradProgram || '');
  if (raw.trim().startsWith('{')) {
    try { avatar = JSON.parse(raw).avatar || ''; } catch { /* no saved Chap */ }
  }
  const first = (mentor.name || '').split(' ')[0] || 'Your match';
  const theirYear = mentor.grad_year || mentor.gradYear;
  return (
    <figure className="w-full max-w-[22rem]">
      <div className="flex items-center">
        <ChapAvatar avatar={avatar} seed={seed} size={56} title="Your Chap" className="ring-2 ring-[#F4EEE1]" />
        <BridgeMark deck="#F4EEE1" hangers="#B9C3D6" className="-mx-1 h-auto min-w-0 flex-1" />
        <ChapAvatar avatar={mentor.chapAvatar} seed={mentor.id || mentor.name} size={56} title={`${first}'s Chap`} className="ring-2 ring-[#F4EEE1]" />
      </div>
      <figcaption className="mt-3 flex justify-between gap-4 text-sm text-on-navy-muted">
        <span>
          <span className="block font-semibold text-on-navy">You</span>
          {profile?.gradYear ? `Class of ${profile.gradYear}` : 'Westlake'}
        </span>
        <span className="text-right">
          <span className="block font-semibold text-on-navy">{first}</span>
          {theirYear ? `Class of ${theirYear}` : 'Westlake'}
        </span>
      </figcaption>
    </figure>
  );
}

export default function MatchPage({ session }) {
  const reduce = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const [matchData, setMatchData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [rateLimitData, setRateLimitData] = useState(null);
  
  const [loadingStep, setLoadingStep] = useState(LOADING_STEPS[0]);
  
  // Guard against React Strict Mode double-running useEffect in development
  const didRun = useRef(false);

  useEffect(() => {
    if (!isLoading) return;
    const steps = LOADING_STEPS;
    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < steps.length) {
        setLoadingStep(steps[currentStep]);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    // If no state or profile, navigate away immediately to prevent hanging spinner
    if (!location.state || !location.state.profile) {
      console.warn("MatchPage accessed without location profile state, redirecting to dashboard...");
      navigate(session ? '/dashboard' : '/', { replace: true });
      return;
    }

    if (didRun.current) return;
    didRun.current = true;

    async function getMatch() {
      console.log("MatchPage: starting matchmaking process for profile:", location.state.profile);
      
      // 1. Check rate limit
      const limit = checkLimit();
      if (!limit.allowed) {
        console.warn("MatchPage: Rate limit exceeded");
        setRateLimitData(limit);
        setIsLoading(false);
        return;
      }

      try {
        let result;
        try {
          result = await findBestMatch(location.state.profile);
        } catch (err) {
          const errMsg = err.message || '';
          const isServerError = errMsg.includes('503') || errMsg.includes('429') || errMsg.includes('502') || errMsg.includes('504') || errMsg.includes('500') || errMsg.includes('fetch') || errMsg.includes('Failed to fetch') || errMsg.includes('connection');
          
          if (location.state.profile.matchType === 'ai' && isServerError) {
            console.warn("MatchPage: Gemini AI Match failed with server error. Falling back to Quick Algo Match...", err);
            const fallbackProfile = { ...location.state.profile, matchType: 'algo' };
            result = await findBestMatch(fallbackProfile);
            if (result) {
              result.fallbackToAlgo = true;
              result.fallbackError = errMsg;
            }
          } else {
            throw err;
          }
        }
        console.log("MatchPage: match engine result:", result);
        
        if (result && result.mentor) {
          setMatchData(result);
          // 2. Log match successfully in local storage
          recordMatch();

          // 3. Dynamically increment the match count in Supabase to balance load
          try {
            const currentCount = result.mentor.match_count || 0;
            console.log(`MatchPage: updating mentor ${result.mentor.id} match count to ${currentCount + 1}`);
            await supabase
              .from('mentors')
              .update({ match_count: currentCount + 1 })
              .eq('id', result.mentor.id);
          } catch (updateErr) {
            console.error("MatchPage: failed to update mentor match count:", updateErr);
          }

          // 4. Save match relation securely to user's networking CRM table if not already created
          if (session?.user?.id) {
            try {
              console.log("MatchPage: checking for existing student match entry in database...");
              const { data: existingMatch, error: selectErr } = await supabase
                .from('student_matches')
                .select('id')
                .eq('user_id', session.user.id)
                .eq('mentor_id', result.mentor.id)
                .maybeSingle();

              if (selectErr) {
                console.error("MatchPage: error checking existing matches:", selectErr);
              }

              if (!existingMatch) {
                console.log(`MatchPage: inserting new match for user ${session.user.id} and mentor ${result.mentor.id}`);
                const { error: insertErr } = await supabase
                  .from('student_matches')
                  .insert([{
                    user_id: session.user.id,
                    mentor_id: result.mentor.id,
                    status: 'Matched'
                  }]);
                
                if (insertErr) {
                  console.error("MatchPage: failed to insert student match:", insertErr);
                }
              } else {
                console.log("MatchPage: match entry already exists in database, skipping insert.");
              }
            } catch (dbErr) {
              console.error("MatchPage: database exception during CRM sync:", dbErr);
            }
          }
        } else {
          console.error("MatchPage: match engine returned a null result or missing mentor");
          setError(true);
          setErrorMessage("We couldn't find a Chap on a path like yours yet. Try again later, or browse everyone in Find.");
        }
      } catch (err) {
        console.error("MatchPage: uncaught exception during matchmaking:", err);
        setError(true);
        setErrorMessage("We couldn't find a match this time. Check your connection and try again.");
      } finally {
        setIsLoading(false);
      }
    }

    getMatch();
  }, [location.state, session, navigate]);

  // If no state or profile, return a replacement Navigate component as a secondary guard
  if (!location.state || !location.state.profile) {
    return <Navigate to={session ? "/dashboard" : "/"} replace />;
  }
  
  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-md">
          <h1 className="font-heading text-3xl font-semibold text-ink tracking-tight">
            Finding your match
          </h1>
          <TrailLoader step={Math.max(0, LOADING_STEPS.indexOf(loadingStep))} total={LOADING_STEPS.length} className="mt-6" />
          <AnimatePresence mode="wait">
            <motion.p
              key={loadingStep}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={tr.base}
              className="mt-4 border-l-2 border-rule-strong pl-4 text-ink-muted"
              role="status"
            >
              {loadingStep}
            </motion.p>
          </AnimatePresence>
        </div>
        <LegalLinks className="mt-12" />
      </div>
    );
  }

  // Rate limit screen
  if (rateLimitData) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex flex-col items-center justify-center px-6 py-14">
        <div className="w-full max-w-md">
          <p className="text-sm text-ink-faint">Matchmaking paused</p>
          <h1 className="mt-2 font-heading text-title font-semibold text-ink tracking-tight">
            You've used both matches for now
          </h1>
          <span className="mt-6 block h-0.5 w-20 bg-action" aria-hidden="true" />
          <p className="mt-6 text-ink-muted leading-relaxed">
            You get two new matches every two weeks.
          </p>

          {rateLimitData.nextAvailableDate && (
            <dl className="mt-8 border-t border-rule pt-5">
              <dt className="text-sm text-ink-faint">Next match available</dt>
              <dd className="mt-1 font-heading text-xl text-ink tabular">
                {rateLimitData.nextAvailableDate.toLocaleDateString()} at{' '}
                {rateLimitData.nextAvailableDate.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </dd>
            </dl>
          )}

          <Link
            to={session ? '/dashboard' : '/'}
            className="btn btn-primary btn-lg mt-10"
          >
            Back to dashboard
          </Link>
        </div>
        <LegalLinks className="mt-12" />
      </div>
    );
  }

  if (error || !matchData || !matchData.mentor) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex flex-col items-center justify-center px-6 py-14">
        <div className="w-full max-w-md">
          {/* Same back path as the match itself, in the same place. */}
          <Link
            to={session ? '/dashboard' : '/'}
            className="mb-8 inline-flex min-h-11 items-center text-sm font-medium text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Back to dashboard
          </Link>
          <h1 className="font-heading text-title font-semibold text-ink tracking-tight">
            No match right now
          </h1>
          <span className="mt-6 block h-0.5 w-20 bg-action" aria-hidden="true" />
          <p className="mt-6 text-ink-muted leading-relaxed">
            {errorMessage || "We couldn't find a match this time. Check your connection and try again."}
          </p>
          {/* The message can point to Find, so Find gets a button of its own. */}
          <div className="mt-10 flex flex-wrap gap-3">
            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary btn-lg">
              Try again
            </button>
            {session && (
              <Link to="/dashboard?tab=matches" className="btn btn-secondary btn-lg">
                Browse Find
              </Link>
            )}
          </div>
        </div>
        <LegalLinks className="mt-12" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-canvas flex flex-col">
      {/* The peak: a full-bleed navy field announcing the result, with the
          display type at real size. Everything below it is quiet by design. */}
      <div className="navy-field px-4 sm:px-6 lg:px-8 pt-8 pb-14">
        <div className="mx-auto w-full max-w-5xl">
          <div className="flex items-center justify-between gap-4">
            <Link
              to={session ? '/dashboard' : '/'}
              className="inline-flex min-h-11 items-center text-sm text-on-navy-muted hover:text-on-navy transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Back to dashboard
            </Link>
            <ThemeControls />
          </div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: ease.out }}
            className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end lg:gap-16"
          >
            <div>
              <p className="text-sm text-on-navy-muted">
                {matchData?.isAIPowered ? 'Matched on your profile' : 'Matched from the directory'}
              </p>
              <h1 className="mt-3 font-heading text-5xl sm:text-6xl lg:text-display font-semibold text-on-navy">
                <span className="relative inline-block">
                  Your match
                  <DiamondBurst delay={0.35} rx={190} ry={72} />
                </span>
              </h1>
              <span className="rule-draw mt-8 block h-0.5 w-28 bg-accent-navy" aria-hidden="true" />
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-on-navy-muted">
                A Chap whose path runs close to yours. The first message is drafted
                below for you to edit and send.
              </p>

              {matchData?.fallbackToAlgo && (
                <div className="mt-8 border-l-2 border-heritage pl-4">
                  <p className="text-sm text-on-navy">The AI matcher didn't answer</p>
                  <p className="text-sm text-on-navy-muted">
                    This match comes from the directory's own ranking instead.
                  </p>
                  {import.meta.env.DEV && matchData?.fallbackError && (
                    <p className="mt-1.5 text-xs text-on-navy-muted">
                      Dev diagnostic: {matchData.fallbackError}
                    </p>
                  )}
                </div>
              )}
            </div>
            <MatchBridge profile={location.state.profile} mentor={matchData.mentor} seed={session?.user?.id || location.state.profile?.name} />
          </motion.div>
        </div>
      </div>
      <PosterArt name="wide" className="w-full h-[150px] sm:h-[220px] bg-[#F6E9CC]" />
      <JacketStripe />

      <div className="px-4 sm:px-6 lg:px-8 pb-16">
        <div className="mx-auto w-full max-w-5xl pt-14 grid grid-cols-1 gap-8 md:grid-cols-2 items-start">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: ease.out, delay: 0.15 }}
          >
            <MatchCard matchData={matchData} />
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: ease.out, delay: 0.25 }}
          >
            <OutreachMessage matchData={matchData} userProfile={location.state.profile} session={session} />
          </motion.div>
        </div>
      </div>
      <HillsFooter inner="max-w-5xl box-content px-4 sm:px-6 lg:px-8" />
    </div>
  );
}
