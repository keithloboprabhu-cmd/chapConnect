import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { fadeUp, listItem, spring, staggerDelay, transition } from '../lib/motion';
import { ChapCardSkeleton } from '../components/ui/Skeleton';
import RollingNumber from '../components/motion/RollingNumber';
import SuccessCheck from '../components/motion/SuccessCheck';
import SwapLabel from '../components/motion/SwapLabel';
import { supabase, signOutToWelcome, usingSupabase, isAnonymousSession } from '../utils/supabaseClient';
import RevealedContact from '../components/RevealedContact';
import { LEGAL } from '../legal/legalConfig';
import Autocomplete from '../components/Autocomplete';
import { 
  Save, 
  Plus, 
  Loader2, 
  Trash2, 
  User,
  FolderHeart,
  CheckCircle2,
  Home,
  LogOut,
  Mail,
  Lock,
  Newspaper,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Search,
  X,
  Users,
  MessageCircleQuestion,
  Sparkles,
  Link2,
  Star,
} from 'lucide-react';
import { cn } from '../utils/cn';
import TabBar from '../components/ui/TabBar';
import { JacketStripe, HillsFooter, Sticker, Diamond } from '../components/hills';
import { Contours, Stamp } from '../components/hills/motifs';
import HomeHero from '../components/hills/HomeHero';
import RankList from '../components/hills/RankList';
import { homeSegment, homeStats } from '../utils/homeSegment';
import ChapTrailHeader from '../components/hills/ChapTrailHeader';
import { trailVerdict } from '../components/hills/trail';
import { COLLEGES, MAJORS } from '../utils/colleges';
import { findAlumniMatches, generateAlumniOutreachDraft } from '../utils/alumniMatchingEngine';
import MessageBoard from '../components/MessageBoard';
import SendMessageModal from '../components/SendMessageModal';
import LegalLinks from '../components/LegalLinks';
import MemberProfile from '../components/MemberProfile';
import NavRunner from '../components/NavRunner';
import SimilarChaps from '../components/SimilarChaps';
import Circles from '../components/Circles';
import { inCircle, circleLabel } from '../utils/circles';
import OpenToPicker from '../components/OpenToPicker';
import JobsEditor from '../components/JobsEditor';
import WestlakeHighlights from '../components/WestlakeHighlights';
import { tagKey, toList, westlakeLine } from '../utils/westlakeHighlights';
import StayingInTouch from '../components/StayingInTouch';
import FilterMenu from '../components/ui/FilterMenu';
import SegmentedControl from '../components/ui/SegmentedControl';
import GroupsView from '../components/GroupsView';
import AskChap from '../components/AskChap';
import { parseSmartQuery, matchesSmart, INDUSTRIES } from '../utils/smartSearch';
import { yearsLabel } from '../utils/jobs';
import { openToLabels } from '../utils/openTo';
import { getBoardPosts, initMessageBoard } from '../utils/messageBoardStore';
import { artFor } from '../utils/newsArt';
import ChapAvatar from '../components/ChapAvatar';
import ChapPicker from '../components/ChapPicker';
import ChapLogo from '../components/ChapLogo';
import ThemeControls from '../components/ui/ThemeControls';

// How many ranked alumni to pull for the matching tab's filters (the home
// column shows the top few of the same list).
// The whole directory is scored once, so search and filters cover everyone.
const MATCH_POOL = 5000;
const PAGE = 30;
// Find shows this many options per filter group until asked for more.
// matchingEngine fills these in when a record has no school or career, so
// they aren't real values to filter on.
const PLACEHOLDER_VALUES = new Set(['University', 'Professional']);
const NO_FILTERS = { q: '', college: '', company: '', gradYear: '', location: '', industry: '', major: '', activity: '', circle: '' };
import { isContactUnlocked, recordReply, getMessagesBetween } from '../utils/messageRelayStore';
import ChapEmpty from '../components/ChapEmpty';

export default function Dashboard({ session }) {
  // The open tab lives in the URL (?tab=matches|board|profile; Home has none),
  // so refresh, Back and shared links all land on the same section.
  const [searchParams, setSearchParams] = useSearchParams();
  const TAB_KEYS = ['home', 'matches', 'board', 'profile', 'groups', 'ask'];
  const activeTab = TAB_KEYS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'home';
  const setActiveTab = (key) => {
    if (key === activeTab) return;
    setSearchParams(key === 'home' ? {} : { tab: key });
    window.scrollTo({ top: 0 });
  };
  const [matches, setMatches] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Alumni-to-alumni matching state
  const [alumniMatches, setAlumniMatches] = useState([]);
  const [matchFilters, setMatchFilters] = useState(NO_FILTERS);
  const [newsPosts, setNewsPosts] = useState([]);
  const [directoryView, setDirectoryView] = useState('match'); // 'match' | 'class'
  // The masthead's shadow fades in once the page has scrolled under it.
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8));
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [smartOff, setSmartOff] = useState([]);   // parsed search filters the user removed
  const [askWaiting, setAskWaiting] = useState(0); // questions sent to you, unanswered
  const [askFresh, setAskFresh] = useState(0);     // new answers to your own questions
  const onAskCounts = useCallback((waiting, fresh) => { setAskWaiting(waiting); setAskFresh(fresh); }, []);
  useEffect(() => {
    initMessageBoard().then(() => setNewsPosts(getBoardPosts()));
  }, []);
  const [loadingAlumniMatches, setLoadingAlumniMatches] = useState(false);
  const [selectedRecipientForMessage, setSelectedRecipientForMessage] = useState(null);
  // The Chap whose full profile is open in the drawer (a match: { candidate, threads, score }).
  const [viewingChap, setViewingChap] = useState(null);
  // Ask names alumni by candidate; the match adds the shared threads the message draft uses.
  const viewChapById = (c) => setViewingChap(alumniMatches.find(m => String(m.candidate.id) === String(c.id)) || { candidate: c });
  const [messageRelayTick, setMessageRelayTick] = useState(0);
  
  // Notes local state
  const [savingNoteId, setSavingNoteId] = useState(null);
  const [notesState, setNotesState] = useState({});

  // Profile Editor state
  const [profileForm, setProfileForm] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);

  const navigate = useNavigate();
  const isAlumniMentor = profile?.flow_type === 'established' || profile?.flow_type === 'post_schooling';
  // Only current high-school students match. Everyone else (recent grads in
  // undergrad + established alumni + admins) gets the directory instead.
  const isStudent = profile?.flow_type === 'student';
  const canSeeDirectory = !isStudent;
  // Which Home to show. In dev, ?as=student|college|alum previews the others.
  const previewAs = import.meta.env.DEV ? searchParams.get('as') : null;
  const segment = ['student', 'college', 'alum'].includes(previewAs) ? previewAs : homeSegment(profile, profileForm);
  const myGradYear = parseInt(profile?.grad_year || profile?.gradYear, 10) || null;
  const myCollege = profileForm?._rawMeta?.undergradCollege || profileForm?.college || profile?.college || '';
  const myCity = (profileForm?.location || profile?.location || '').split(',')[0].trim();
  const homeNums = homeStats(alumniMatches, { college: segment === 'student' ? '' : myCollege, city: myCity, gradYear: myGradYear });
  const openFind = (filters = {}) => { setMatchFilters({ ...NO_FILTERS, ...filters }); setActiveTab('matches'); };
  const goHome = (where) => {
    if (where === 'ask') return setActiveTab('ask');
    // "Find other Chaps" opens everyone, not just your city.
    if (where === 'find') return openFind();
  };

  useEffect(() => {
    if (!session?.user?.id) return;

    async function fetchDashboardData() {
      try {
        // 1. Fetch user profile (ordering by created_at desc to always load the latest profile created)
        const { data: profiles, error: profileErr } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        let profileData = profiles?.[0] || null;

        if (profileErr) {
          console.error("Error fetching profile:", profileErr);
        } else if (profileData) {
          // Auto-correct: a profile flagged as a current HS student whose grad
          // year has already passed is really an alumnus — switch to the alumni
          // experience and persist the fix.
          const currentYear = new Date().getFullYear();
          if (profileData.flow_type === 'student' && profileData.grad_year && profileData.grad_year < currentYear) {
            profileData = { ...profileData, flow_type: 'post_schooling' };
            supabase
              .from('user_profiles')
              .update({ flow_type: 'post_schooling' })
              .eq('user_id', session.user.id)
              .then(({ error }) => { if (error) console.error('Failed to auto-correct flow_type:', error); });
          }

          setProfile(profileData);

          // Convert database arrays to comma-separated strings for form state inputs
          const toString = (arr) => Array.isArray(arr) ? arr.join(', ') : (arr || '');
          const PRESET_GRAD_SCHOOLS = ['UT Austin', 'Stanford', 'Harvard', 'Duke', 'UCLA', 'Yale', 'Columbia', 'MIT'];
          const PRESET_GRAD_PROGRAMS = ['Medicine', 'Law', 'MBA', 'PhD/Masters', 'Residency'];
          const PRESET_INDUSTRIES = ['Technology', 'Finance', 'Consulting', 'Healthcare', 'Education', 'Marketing', 'Law', 'Engineering', 'Real Estate'];

          let parsedMeta = {};
          const isAlumniFlow = profileData.flow_type === 'post_schooling' || profileData.flow_type === 'established';
          if (profileData.post_grad_program && String(profileData.post_grad_program).trim().startsWith('{')) {
            try {
              parsedMeta = JSON.parse(profileData.post_grad_program || '{}');
            } catch (e) {
              console.error("Error parsing alumni meta:", e);
            }
          }

          const isCustomGradSchool = profileData.post_grad_school && !PRESET_GRAD_SCHOOLS.includes(profileData.post_grad_school);
          const isCustomGradProgram = !isAlumniFlow && profileData.post_grad_program && !PRESET_GRAD_PROGRAMS.includes(profileData.post_grad_program);
          const isCustomIndustry = profileData.career && !PRESET_INDUSTRIES.includes(profileData.career);

          const standardContactPlatforms = ['Email', 'LinkedIn', 'Instagram', 'Phone'];
          const isCustomContactPlatform = parsedMeta.contactPlatform && !standardContactPlatforms.includes(parsedMeta.contactPlatform);

          setProfileForm({
            ...profileData,
            targetColleges: toString(profileData.target_colleges),
            targetMajors: toString(profileData.target_majors),
            targetCareers: toString(profileData.target_careers),
            activities: toString(profileData.high_school_activities),
            classes: toString(profileData.favorite_classes),
            westlakeHighlight: parsedMeta.westlakeHighlight || '',
            
            post_grad_school: isCustomGradSchool ? 'Other' : (profileData.post_grad_school || ''),
            other_post_grad_school: isCustomGradSchool ? profileData.post_grad_school : '',
            
            post_grad_program: isCustomGradProgram ? 'Other' : (isAlumniFlow ? '' : (profileData.post_grad_program || '')),
            other_post_grad_program: isCustomGradProgram ? profileData.post_grad_program : '',
            
            career: isAlumniFlow ? (profileData.career || '') : (isCustomIndustry ? 'Other' : (profileData.career || '')),
            other_career: isCustomIndustry ? profileData.career : '',

            firstGrad: parsedMeta.firstGrad || '',
            secondGrad: parsedMeta.secondGrad || '',
            // A LinkedIn saved before it became one of the reach options fills that option in.
            contactPlatform: isCustomContactPlatform ? 'Other' : (parsedMeta.contactPlatform || (parsedMeta.linkedin ? 'LinkedIn' : '')),
            otherContactPlatform: isCustomContactPlatform ? parsedMeta.contactPlatform : '',
            contactInfo: parsedMeta.contactInfo || (!parsedMeta.contactPlatform && parsedMeta.linkedin) || '',
            // Alumni meta preserved so editing the profile doesn't drop fields
            // that have no dedicated editor input (undergrad/education).
            _rawMeta: parsedMeta,
            pastJobs: (Array.isArray(parsedMeta.jobs) ? parsedMeta.jobs : []).filter(j => !j.current),
            identity: {
              linkedin: parsedMeta.linkedin || '',
              mailingAddress: profileData.mailing_address || '',
            },
            groups: Array.isArray(parsedMeta.groups) ? parsedMeta.groups : [],
            avatar: parsedMeta.avatar || '',
            openTo: Array.isArray(parsedMeta.openTo) ? parsedMeta.openTo : [],
            alumniStatus: parsedMeta.status || '',
            working: parsedMeta.working === true ? 'yes'
              : parsedMeta.working === false ? 'no'
              : (parsedMeta.status === 'working' ? 'yes' : (parsedMeta.status ? 'no' : '')),
            newsletterConsent: !!parsedMeta.newsletterConsent,
            contactConsent: !!parsedMeta.contactConsent
          });
        }

        // 2. Fetch matches (joining mentors)
        const { data: matchesData, error: matchesErr } = await supabase
          .from('student_matches')
          .select(`
            id,
            status,
            notes,
            mentor_id,
            mentors (
              id,
              name,
              grad_year,
              college,
              first_grad_education,
              second_grad_education,
              education,
              current_position,
              location,
              role
            )
          `)
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });

        if (matchesErr) {
          console.error("Error fetching matches:", matchesErr);
        } else {
          setMatches(matchesData || []);
          // Populate initial local notes state
          const initialNotes = {};
          matchesData?.forEach(m => {
            initialNotes[m.id] = m.notes || '';
          });
          setNotesState(initialNotes);
        }
      } catch (err) {
        console.error("Dashboard load error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [session]);

  const getEffectiveProfile = () => {
    if (profile?.flow_type === 'student') {
      return {
        ...profile,
        college: profile.target_colleges?.[0] || '',
        major: profile.target_majors?.[0] || '',
        career: profile.target_careers?.[0] || '',
      };
    }
    if (profile && (profile.college || profile.name || profile.grad_year)) return profile;
    if (profileForm && (profileForm.college || profileForm.name || profileForm.grad_year)) {
      return {
        ...profileForm,
        grad_year: profileForm.grad_year || profile?.grad_year,
        college: profileForm.college || profile?.college,
        name: profileForm.name || profile?.name || session?.user?.user_metadata?.full_name || 'Alum',
        post_grad_school: profileForm.post_grad_school || 'ALUMNI_METADATA',
        post_grad_program: profileForm.post_grad_program || JSON.stringify({
          undergradCollege: profileForm.college,
          firstGrad: profileForm.firstGrad,
          secondGrad: profileForm.secondGrad,
          contactInfo: profileForm.contactInfo,
        })
      };
    }
    return profile;
  };

  const runAlumniMatching = async () => {
    // With no profile yet, everyone still shows, just unranked.
    const targetProfile = getEffectiveProfile() || {};
    setLoadingAlumniMatches(true);
    try {
      const results = await findAlumniMatches(targetProfile, { limit: MATCH_POOL });
      setAlumniMatches(results);
    } catch (err) {
      console.error("Failed to run alumni matching:", err);
    } finally {
      setLoadingAlumniMatches(false);
    }
  };

  useEffect(() => {
    // Wait for the profile. Ranked without it, the list is in no useful order,
    // includes you, and is never redone, because it's no longer empty.
    if (loading) return undefined;
    let active = true;
    const targetProfile = getEffectiveProfile() || {};
    if (alumniMatches.length === 0 && !loadingAlumniMatches) {
      findAlumniMatches(targetProfile, { limit: MATCH_POOL }).then(results => {
        if (active) setAlumniMatches(results);
      }).catch(err => {
        console.error("Failed to run alumni matching:", err);
      });
    }
    return () => { active = false; };
  }, [loading, profile, profileForm, isStudent, alumniMatches.length, loadingAlumniMatches]);

  const checkUnlocked = (uid, cid) => {
    if (messageRelayTick < 0) return false;
    return isContactUnlocked(uid, cid);
  };

  const handleStatusChange = async (matchId, newStatus) => {
    const { error } = await supabase
      .from('student_matches')
      .update({ status: newStatus })
      .eq('id', matchId);

    if (error) {
      alert("Error updating status");
    } else {
      setMatches(prev => prev.map(m => m.id === matchId ? { ...m, status: newStatus } : m));
    }
  };



  const handleNotesChange = (matchId, text) => {
    setNotesState(prev => ({ ...prev, [matchId]: text }));
  };

  const handleSaveNotes = async (matchId) => {
    setSavingNoteId(matchId);
    const { error } = await supabase
      .from('student_matches')
      .update({ notes: notesState[matchId] })
      .eq('id', matchId);

    setSavingNoteId(null);
    if (error) {
      alert("Failed to save notes");
    }
  };

  const handleDeleteMatch = async (matchId) => {
    if (!window.confirm("Remove this match from your dashboard?")) return;

    const { error } = await supabase
      .from('student_matches')
      .delete()
      .eq('id', matchId);

    if (error) {
      alert("Failed to delete match");
    } else {
      setMatches(prev => prev.filter(m => m.id !== matchId));
      setNotesState(prev => {
        const copy = { ...prev };
        delete copy[matchId];
        return copy;
      });
    }
  };

  const toggleGroup = async (id) => {
    const groups = (profileForm.groups || []).includes(id)
      ? profileForm.groups.filter(g => g !== id)
      : [...(profileForm.groups || []), id];
    const meta = { ...(profileForm._rawMeta || {}), groups };
    setProfileForm(f => ({ ...f, groups, _rawMeta: meta }));
    const { error } = await supabase.from('user_profiles')
      .update({ post_grad_program: JSON.stringify(meta) })
      .eq('user_id', session.user.id);
    if (error) console.error('Failed to save group membership:', error);
  };

  const handleProfileFormChange = (e) => {
    const { name, type, value, checked } = e.target;
    setProfileForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileSaveSuccess(false);

    // Helpers to convert string inputs back into Postgres arrays
    const toArray = (val) => {
      if (!val) return null;
      if (Array.isArray(val)) return val;
      return val.split(',').map(s => s.trim()).filter(Boolean);
    };

    const targetCollegesArr = toArray(profileForm.targetColleges);
    const targetMajorsArr = toArray(profileForm.targetMajors);
    const targetCareersArr = toArray(profileForm.targetCareers);
    const activitiesArr = toArray(profileForm.activities);
    const classesArr = toArray(profileForm.classes);

    const isAlumniFlow = profileForm.flow_type === 'post_schooling' || profileForm.flow_type === 'established';
    let finalPostGradProgram = null;
    if (isAlumniFlow) {
      const contactPlatformVal = profileForm.contactPlatform === 'Other' 
        ? profileForm.otherContactPlatform 
        : profileForm.contactPlatform;
      const working = profileForm.working === 'yes';
      finalPostGradProgram = JSON.stringify({
        ...(profileForm._rawMeta || {}),   // keep undergrad/education fields
        working,
        status: working ? 'working' : 'not_working',
        firstGrad: profileForm.firstGrad || '',
        secondGrad: profileForm.secondGrad || '',
        contactPlatform: contactPlatformVal || '',
        contactInfo: profileForm.contactInfo || '',
        newsletterConsent: !!profileForm.newsletterConsent,
        contactConsent: !!profileForm.contactConsent,
        avatar: profileForm.avatar || profileForm._rawMeta?.avatar || '',
        openTo: profileForm.openTo || [],
        westlakeHighlight: (profileForm.westlakeHighlight || '').trim() || null,
        jobs: [
          ...(working && (profileForm.company || profileForm.career)
            ? [{ ...((profileForm._rawMeta?.jobs || []).find(j => j.current) || {}), company: profileForm.company || '', role: profileForm.career || '', location: profileForm.location || '', current: true }]
            : []),
          ...(profileForm.pastJobs || []).filter(j => j.company || j.role).map(j => ({ ...j, current: false })),
        ],
        linkedin: profileForm.contactPlatform === 'LinkedIn' ? (profileForm.contactInfo || null) : null,
        groups: profileForm.groups || [],
        // No longer collected; undefined drops any value an older profile saved.
        shareIdentity: undefined,
        gender: undefined,
        background: undefined,
      });
    } else {
      finalPostGradProgram = profileForm.post_grad_program === 'Other' ? profileForm.other_post_grad_program : (profileForm.post_grad_program || null);
    }

    // If they picked "current student" but already graduated, coerce to alumni.
    const gradYearNum = parseInt(profileForm.grad_year, 10);
    let effectiveFlow = profileForm.flow_type || 'student';
    if (effectiveFlow === 'student' && gradYearNum && gradYearNum < new Date().getFullYear()) {
      effectiveFlow = 'post_schooling';
    }

    const updatedProfile = {
      name: profileForm.name,
      grad_year: gradYearNum,
      flow_type: effectiveFlow,
      email: profileForm.email || null,
      college: profileForm.college || null,
      location: isAlumniFlow && profileForm.working !== 'yes' ? null : (profileForm.location || null),
      company: isAlumniFlow && profileForm.working !== 'yes' ? null : (profileForm.company || null),
      career: isAlumniFlow
        ? (profileForm.working === 'yes' ? (profileForm.career || null) : null)
        : (profileForm.career === 'Other' ? profileForm.other_career : (profileForm.career || null)),
      post_grad_school: profileForm.post_grad_school === 'Other' ? profileForm.other_post_grad_school : (profileForm.post_grad_school || null),
      post_grad_program: finalPostGradProgram,
      target_colleges: targetCollegesArr,
      target_majors: targetMajorsArr,
      target_careers: targetCareersArr,
      high_school_activities: activitiesArr,
      favorite_classes: classesArr
    };

    // Staff-only, kept out of the profile details other Chaps load.
    const mailingAddress = profileForm.identity?.mailingAddress || '';
    if (mailingAddress) {
      supabase.from('user_profiles').update({ mailing_address: mailingAddress }).eq('user_id', session.user.id)
        .then(({ error }) => { if (error) console.warn('mailing_address not saved; run supabase/alumni_platform.sql', error.message); });
    }

    const profileToUpsert = {
      ...updatedProfile,
      user_id: session.user.id
    };

    const { data: savedProfile, error } = await supabase
      .from('user_profiles')
      .upsert(profileToUpsert, { onConflict: 'user_id' })
      .select()
      .maybeSingle();

    setIsSavingProfile(false);
    if (error) {
      console.error("Error saving profile:", error);
      alert("Couldn't save your profile. Your edits are still here; check your connection and save again.");
    } else {
      // Sync local profile state with updated values
      const mergedProfile = savedProfile || { ...profile, ...profileToUpsert };
      setProfile(mergedProfile);
      // Reflect any auto-correction (student → alumni) back into the form + view.
      if (effectiveFlow !== profileForm.flow_type) {
        setProfileForm(prev => ({ ...prev, flow_type: effectiveFlow }));
        setActiveTab('home');
      }
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
    }
  };

  // Plain sign-out: keeps the profile, just ends the session and returns to the
  // welcome screen so a different person can sign in.
  const handleLogOut = async () => {
    const anon = usingSupabase && isAnonymousSession(session);
    const ask = anon
      ? "You joined without Google, so this account lives only in this browser. If you log out, you won't be able to get back into it. Log out anyway?"
      : 'Log out of ChapConnect?';
    if (!window.confirm(ask)) return;
    await signOutToWelcome();
  };

  // "Get a copy" from the Privacy Policy: everything we hold about you as JSON.
  const handleExportData = async () => {
    let data;
    if (usingSupabase) {
      const res = await supabase.rpc('export_my_data');
      if (res.error) { alert(`Couldn't prepare your data: ${res.error.message}`); return; }
      data = res.data;
    } else {
      const parse = (v) => { try { return JSON.parse(v); } catch { return v; } };
      data = {
        exportedAt: new Date().toISOString(),
        note: 'Offline mode: everything ChapConnect has saved in this browser.',
        profile,
        browserData: Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('cc_')).map(k => [k, parse(localStorage.getItem(k))])),
      };
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'chapconnect-my-data.json' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // "Delete" from the Privacy Policy. With the database, delete_my_account()
  // removes the account and everything tied to it on the server.
  const handleDeleteAccount = async () => {
    const typed = window.prompt('This deletes your ChapConnect account, profile, messages, questions and group posts. Answers you gave to other Chaps stay up without your name. This can\'t be undone.\n\nType DELETE to confirm.');
    if (typed?.trim().toUpperCase() !== 'DELETE') return;
    if (!usingSupabase) { await handleResetDevMode({ confirmed: true }); return; }
    setLoading(true);
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      setLoading(false);
      alert(`Couldn't delete your account: ${error.message}. Email ${LEGAL.contactEmail} and we'll do it for you.`);
      return;
    }
    await signOutToWelcome();
  };

  const handleResetDevMode = async ({ confirmed = false } = {}) => {
    if (!confirmed && !window.confirm("Delete your profile and matches and start onboarding again? This can't be undone.")) return;
    
    setLoading(true);
    try {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const isValidUuid = uuidRegex.test(session?.user?.id);

      // 1. Delete student matches (only if valid UUID to prevent database crashes)
      if (isValidUuid) {
        const { error: matchesErr } = await supabase
          .from('student_matches')
          .delete()
          .eq('user_id', session.user.id);
        if (matchesErr) throw matchesErr;
      }
        
      // 2. Delete user profile (try deleting by primary key first, then fallback to user_id)
      if (profile?.id) {
        const { error: profileErr } = await supabase
          .from('user_profiles')
          .delete()
          .eq('id', profile.id);
        if (profileErr) throw profileErr;
      } else if (isValidUuid) {
        const { error: profileErr } = await supabase
          .from('user_profiles')
          .delete()
          .eq('user_id', session.user.id);
        if (profileErr) throw profileErr;
      }
        
      // 3. Clear rate limiters and localStorage
      localStorage.removeItem('match_rate_limit');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.includes(`_milestones_`)) {
          localStorage.removeItem(key);
        }
      }

      // 4. Sign out as well and return to the welcome screen. Deleting the
      // profile without ending the session left the user still authenticated,
      // so the welcome screen kept greeting them by the account they had just
      // wiped. signOutToWelcome clears both and hard-redirects.
      await signOutToWelcome();
    } catch (err) {
      console.error("Failed to reset dev profile:", err);
      alert("Reset failed: " + err.message);
      setLoading(false);
    }
  };

  const handleFindMatch = (matchType = 'ai', forceNoTimeout = false) => {
    if (profile) {
      // Bypasses onboarding forms completely by going straight to /match with current mapped profile data!
      const toArray = (val) => {
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') return val.split(',').map(s => s.trim()).filter(Boolean);
        return [];
      };

      // Extract IDs of mentors already matched on their dashboard to prevent duplicates
      const excludedIds = matches.map(m => m.mentor_id).filter(Boolean);

      const profileForMatch = {
        name: profile.name,
        gradYear: profile.grad_year,
        flow_type: profile.flow_type,
        college: profile.college,
        targetColleges: profile.target_colleges || toArray(profileForm.targetColleges),
        targetMajors: profile.target_majors || toArray(profileForm.targetMajors),
        targetCareers: profile.target_careers || toArray(profileForm.targetCareers),
        activities: profile.high_school_activities || toArray(profileForm.activities),
        classes: profile.favorite_classes || toArray(profileForm.classes),
        location: profile.location,
        company: profile.company,
        career: profile.career,
        postGradSchool: profile.post_grad_school,
        postGradProgram: profile.post_grad_program,
        excludedIds: excludedIds,
        matchType: matchType,
        forceNoTimeout: forceNoTimeout
      };
      navigate('/match', { state: { profile: profileForMatch } });
    } else {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-sunken panel">
        <Loader2 className="w-16 h-16 text-ink-faint animate-spin mb-6" />
        <h2 className="text-3xl font-semibold text-ink tracking-tight">Loading your Chaps…</h2>
        <LegalLinks className="mt-8" />
      </div>
    );
  }

  const labelClass = "label";
  const inputClass = "input";
  const isWorkingFlow = profileForm.flow_type === 'post_schooling' || profileForm.flow_type === 'established';

  // Plain-English search: "software in SF" becomes filters.
  const smart = matchFilters.q.trim()
    ? parseSmartQuery(matchFilters.q, alumniMatches.map(m => m.candidate))
    : { filters: {}, chips: [], rest: '' };
  const smartFilters = Object.fromEntries(Object.entries(smart.filters).filter(([k]) => !smartOff.includes(k)));
  const smartChips = smart.chips.filter(ch => !smartOff.includes(ch.key));

  const filteredMatches = alumniMatches.filter((m) => {
    const c = m.candidate;
    const f = matchFilters;
    if (f.circle && !inCircle(m, f.circle)) return false;
    if (f.q && !matchesSmart(c, smartFilters, smart.rest)) {
      // Fall back to a plain text match so names and odd words still work.
      const needle = f.q.trim().toLowerCase();
      const hay = [c.name, c.primarySchool, c.primaryMajor, c.company, c.primaryCareer, c.location, ...openToLabels(c.openTo), ...toList(c.activities), ...toList(c.classes), c.highlight].join(' ').toLowerCase();
      if (Object.keys(smartFilters).length || !hay.includes(needle)) return false;
    }
    if (f.industry && c.industry !== f.industry) return false;
    if (f.major && c.primaryMajor !== f.major) return false;
    if (f.college && c.primarySchool !== f.college) return false;
    if (f.company && c.company !== f.company) return false;
    if (f.gradYear && String(c.gradYear) !== f.gradYear) return false;
    if (f.location && c.location !== f.location) return false;
    if (f.activity && !toList(c.activities).some(a => tagKey(a) === tagKey(f.activity))) return false;
    return true;
  });

  const pagedMatches = filteredMatches.slice(0, visibleCount);
  const directoryGroups = directoryView === 'class'
    ? [...new Set(pagedMatches.map(m => m.candidate.gradYear || 0))]
        .sort((a, b) => b - a)
        .map(year => ({
          key: String(year),
          label: year ? `Class of ${year}` : 'Class year not listed',
          items: pagedMatches.filter(m => (m.candidate.gradYear || 0) === year),
        }))
    : [{ key: 'all', label: null, items: pagedMatches }];

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="masthead sticky top-0 z-30 navy-field" data-scrolled={scrolled ? 'true' : undefined}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="h-px bg-on-navy/50 mt-2" aria-hidden="true" />
          <div className="flex h-16 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-3 min-w-0 cursor-pointer"
              aria-label="ChapConnect home"
            >
              <ChapLogo onNavy className="h-9 sm:h-10 w-auto shrink-0" title="" />
              <span className="wordmark wordmark-keyline text-2xl sm:text-[1.75rem] leading-none">ChapConnect</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-3">
              <ThemeControls className="hidden sm:flex" />
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="shrink-0 cursor-pointer rounded-full"
                style={{ borderRadius: '9999px' }}
                aria-label="Edit your profile"
                title="Edit profile"
              >
                <ChapAvatar avatar={profileForm.avatar} seed={profile?.user_id || profile?.name} size={36} className="border-2 border-on-navy" />
              </button>
              <button
                onClick={handleLogOut}
                className="btn btn-secondary btn-sm"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          </div>

          <TabBar
            onNavy
            className="-mx-3 hidden sm:flex"
            active={activeTab}
            onChange={setActiveTab}
            items={[
              ...NAV_ITEMS(askWaiting + askFresh),
            ]}
          />
          <div className="h-px bg-on-navy/50 mb-2" aria-hidden="true" />
        </div>
        <JacketStripe />
      </header>

      {activeTab === 'home' && (
        <HomeHero
          firstName={profile?.name?.split(' ')[0]}
          gradYear={myGradYear}
          matches={alumniMatches}
          segment={segment}
          me={{ college: myCollege, city: myCity, atMyCollege: homeNums.atMyCollege, inMyCity: homeNums.inMyCity, waiting: askWaiting }}
          onGo={goHome}
        />
      )}
      <div className="flex-1 bg-[var(--wall)]">
      <main className="w-full max-w-[1400px] mx-auto overflow-x-clip px-3 sm:px-6 lg:px-10 py-6 sm:py-8 pb-10">

      {activeTab === 'matches' ? (
        <div className="space-y-6 tab-in">
          <div className="relative isolate flex flex-wrap items-end justify-between gap-4">
            <Contours className="absolute -top-8 -right-4 -z-10 h-[170px] w-[70%] text-ink/[0.08]" align="xMaxYMid" />
            <div>
              <Sticker tone="flat" className="text-[17px]">Find Chaps</Sticker>
              <h2 className="font-heading m-0 mt-1 text-[34px] leading-tight text-ink">Every Chap</h2>
              <p className="m-0 mt-1 text-ink-muted">Everyone on ChapConnect, with the Chaps you have the most in common with first.</p>
            </div>
          </div>
          <div className="space-y-6">
            {(() => {
              // Filter menus: every value that actually occurs, most common
              // first, with how many Chaps have it.
              const facet = (get) => {
                const counts = new Map();
                for (const m of alumniMatches) {
                  const v = get(m.candidate);
                  if (v && !PLACEHOLDER_VALUES.has(v)) counts.set(String(v), (counts.get(String(v)) || 0) + 1);
                }
                return [...counts.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
              };
              // Westlake involvements are lists typed by hand, so "Varsity
              // Soccer" and "varsity soccer" count as one, shown as most often typed.
              const facetList = (get) => {
                const counts = new Map();
                for (const m of alumniMatches) {
                  const seen = new Set();
                  for (const v of toList(get(m.candidate))) {
                    const k = tagKey(v);
                    if (!k || seen.has(k)) continue;
                    seen.add(k);
                    const e = counts.get(k) || { n: 0, names: new Map() };
                    e.n += 1;
                    e.names.set(v, (e.names.get(v) || 0) + 1);
                    counts.set(k, e);
                  }
                }
                return [...counts.values()]
                  .map(e => [[...e.names.entries()].sort((a, b) => b[1] - a[1])[0][0], e.n])
                  .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
              };
              const groups = [
                { key: 'location', label: 'City', noun: 'cities', options: facet(c => c.location) },
                { key: 'college', label: 'College', noun: 'colleges', options: facet(c => c.primarySchool) },
                { key: 'activity', label: 'At Westlake', noun: 'teams, clubs and arts', options: facetList(c => c.activities) },
                { key: 'gradYear', label: 'Class', kind: 'years', options: facet(c => c.gradYear) },
                { key: 'industry', label: 'Field', options: facet(c => c.industry), show: (v) => INDUSTRIES[v] || v },
                { key: 'company', label: 'Company', noun: 'companies', options: facet(c => c.company) },
                { key: 'major', label: 'Major', noun: 'majors', options: facet(c => c.primaryMajor) },
              ].filter(g => g.options.length > 0);
              const setFilter = (key, value) => { setVisibleCount(PAGE); setMatchFilters(f => ({ ...f, [key]: value })); };
              const active = Object.values(matchFilters).some(Boolean);

              return (
                <>
                  <label className="relative block">
                    <span className="sr-only">Search alumni</span>
                    <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-faint" strokeWidth={1.75} />
                    <input
                      type="search"
                      value={matchFilters.q}
                      onChange={(e) => { setSmartOff([]); setVisibleCount(PAGE); setMatchFilters(f => ({ ...f, q: e.target.value })); }}
                      placeholder="Try “software in SF” or “went to Arkansas, works at Google”"
                      className="input h-12 pl-12 bg-surface"
                    />
                  </label>

                  <AnimatePresence initial={false}>
                  {smartChips.length > 0 && (
                    <motion.div
                      key="smart-chips"
                      className="relative -mt-2 flex flex-wrap items-center gap-2"
                      aria-live="polite"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: transition.fast }}
                      exit={{ opacity: 0, transition: transition.exit }}
                    >
                      <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                        <Sparkles className="w-4 h-4 text-heritage" strokeWidth={1.75} /> Searching for
                      </span>
                      <AnimatePresence mode="popLayout" initial={false}>
                        {smartChips.map(ch => (
                          <motion.button
                            key={ch.key}
                            layout="position"
                            type="button"
                            className="chip"
                            aria-pressed="true"
                            onClick={() => setSmartOff(o => [...o, ch.key])}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1, transition: transition.fast }}
                            exit={{ opacity: 0, scale: 0.9, transition: transition.exit }}
                            transition={{ layout: spring.snappy }}
                          >
                            <span className="truncate">{ch.label}</span>
                            <X className="w-3.5 h-3.5 shrink-0" aria-label="Remove" />
                          </motion.button>
                        ))}
                      </AnimatePresence>
                      {smart.rest && <span className="text-sm text-ink-faint">plus “{smart.rest}”</span>}
                    </motion.div>
                  )}
                  </AnimatePresence>

                  {groups.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Filter alumni">
                      {groups.map(g => (
                        <FilterMenu
                          key={g.key}
                          label={g.label}
                          noun={g.noun}
                          kind={g.kind}
                          options={g.options}
                          show={g.show}
                          value={matchFilters[g.key]}
                          onChange={(v) => setFilter(g.key, v)}
                        />
                      ))}
                      {active && (
                        <button
                          type="button"
                          onClick={() => setMatchFilters(NO_FILTERS)}
                          className="min-h-10 px-2 text-sm font-semibold text-action-text hover:underline underline-offset-4 cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  )}

                  {alumniMatches.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-rule pt-4 text-sm">
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <p className="text-ink-muted" aria-live="polite">
                          <RollingNumber value={filteredMatches.length} className="font-medium text-ink" />
                          {' '}{filteredMatches.length === 1 ? 'Chap' : 'Chaps'}{active ? ' match' : ' recommended'}
                        </p>
                        <button
                          type="button"
                          onClick={runAlumniMatching}
                          disabled={loadingAlumniMatches}
                          className="btn btn-ghost btn-sm"
                        >
                          <RefreshCw className={`w-4 h-4 ${loadingAlumniMatches ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                          <span>{loadingAlumniMatches ? 'Matching Chaps…' : 'Refresh'}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        {matchFilters.circle && (
                          <button type="button" className="chip" aria-pressed="true" onClick={() => setMatchFilters(f => ({ ...f, circle: '' }))}>
                            <span className="truncate">{circleLabel(matchFilters.circle, alumniMatches, { gradYear: profile?.grad_year })}</span>
                            <X className="w-3.5 h-3.5 shrink-0" aria-label="Remove" />
                          </button>
                        )}
                        <SegmentedControl
                          look="chips"
                          label="Arrange alumni"
                          className="flex-nowrap!"
                          value={directoryView}
                          onChange={setDirectoryView}
                          options={[{ value: 'match', label: 'Best match' }, { value: 'class', label: 'By class' }]}
                        />
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            <div>
              {loadingAlumniMatches ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 wall" aria-busy="true" aria-label="Finding alumni like you…">
                  {[0, 1, 2].map(i => <ChapCardSkeleton key={i} />)}
                </div>
              ) : alumniMatches.length === 0 ? (
                <ChapEmpty
                  avatar="blue:scholar"
                  title="No Chaps here yet"
                  action={<button type="button" onClick={() => setActiveTab('profile')} className="btn btn-secondary">Edit profile</button>}
                >
                  As alumni join, they show up here, the ones you have the most in common with first. Your college, city and Westlake activities decide the order.
                </ChapEmpty>
              ) : filteredMatches.length === 0 ? (
                <ChapEmpty
                  avatar="red:whoa"
                  title="No Chaps match that"
                  action={<button type="button" onClick={() => setMatchFilters(NO_FILTERS)} className="btn btn-secondary">Clear filters</button>}
                >
                  Try a different search, or clear the filters to see everyone.
                </ChapEmpty>
              ) : (
                <div className="space-y-10">
                  {directoryGroups.map(group => (
                    <section key={group.key} aria-label={group.label || 'Recommended alumni'}>
                      {group.label && (
                        <h3 className="mb-4 flex items-baseline gap-3 border-b border-rule pb-2">
                          <span className="font-heading text-xl text-ink">{group.label}</span>
                          <span className="tabular text-sm text-ink-faint">{group.items.length}</span>
                        </h3>
                      )}
                {/* Filtering and re-sorting reflow the cards rather than
                    re-drawing them: cards that stay glide to their new spot,
                    leaving ones fade out of the flow (popLayout), new ones
                    rise in. Delays restart each page of results. */}
                <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 wall">
                  <AnimatePresence mode="popLayout">
                  {group.items.map((m, idx) => {
                    const currentUserId = session?.user?.id || 'local_user';
                    const candId = m.candidate.id;
                    const isUnlocked = checkUnlocked(currentUserId, candId);
                    const sentMsgs = getMessagesBetween(currentUserId, candId);
                    const pendingMsg = sentMsgs.find(msg => msg.replyStatus === 'pending');
                    const firstName = m.candidate.name.split(' ')[0];

                    return (
                      <motion.article
                        key={m.candidate.id || idx}
                        layout="position"
                        transition={{ layout: spring.soft }}
                        variants={listItem}
                        custom={staggerDelay(idx % PAGE)}
                        initial={reduceMotion ? false : 'hidden'}
                        animate="show"
                        exit="exit"
                        className="chap-card card-pro flex flex-col overflow-hidden"
                      >
                        <ChapTrailHeader
                          candidate={m.candidate}
                          threads={m.threads || []}
                          headingLevel={group.label ? 4 : 3}
                          onOpen={() => setViewingChap(m)}
                        />
                        <div className="px-5 pb-5 flex-1">

                          {trailVerdict(m.threads || []) && (
                            <p className="cross-note mt-4 mb-0 flex items-start gap-2.5 px-3 py-2.5 text-[15px] text-ink">
                              <Diamond className="mt-1.5" />
                              <span className="min-w-0">{trailVerdict(m.threads || [])}</span>
                            </p>
                          )}

                          {m.candidate.pastCompanies?.length > 0 && (
                            <p className="mt-3 text-sm text-ink-muted">
                              <span className="font-medium text-ink">Before: </span>
                              {m.candidate.jobs.filter(j => !j.current && j.company).slice(0, 3).map(j => [j.company, yearsLabel(j)].filter(Boolean).join(' ')).join(', ')}
                            </p>
                          )}
                          {(m.candidate.prominentConnector || m.candidate.linkedin) && (
                            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                              {m.candidate.prominentConnector && (
                                <span className="flex items-center gap-1.5 font-medium text-heritage"><Star className="w-4 h-4" strokeWidth={1.75} /> Connector</span>
                              )}
                              {m.candidate.linkedin && (
                                <a href={/^https?:/.test(m.candidate.linkedin) ? m.candidate.linkedin : `https://${m.candidate.linkedin}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-ink-muted hover:text-action-text">
                                  <Link2 className="w-4 h-4" strokeWidth={1.75} /> LinkedIn
                                </a>
                              )}
                            </p>
                          )}
                          {m.candidate.openTo?.length > 0 && (
                            <p className="mt-3 text-sm text-ink-muted">
                              <span className="font-medium text-ink">Happy to hear about: </span>
                              {openToLabels(m.candidate.openTo).join(', ').toLowerCase()}
                            </p>
                          )}
                          {westlakeLine(m.candidate) && (
                            <p className="mt-3 text-sm text-ink-muted">
                              <span className="font-medium text-ink">At Westlake: </span>
                              {westlakeLine(m.candidate)}
                            </p>
                          )}
                          {m.candidate.highlight && (
                            <p className="mt-2 border-l-2 border-heritage pl-3 text-sm text-ink-muted">{m.candidate.highlight}</p>
                          )}

                        </div>

                        {/* Contact status and message action */}
                        <div className="px-5 py-3 border-t border-rule flex items-center justify-between gap-3">
                          <div className="min-w-0 text-xs">
                            {isUnlocked ? (
                              <p className="flex items-center gap-1.5 text-good font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <RevealedContact targetId={m.candidate.id} fallback={m.candidate.email}>
                                  {({ contact }) => <span className="truncate">{contact ? `Reach them at ${contact}` : 'They replied. Their contact is shared.'}</span>}
                                </RevealedContact>
                              </p>
                            ) : pendingMsg ? (
                              <div className="space-y-0.5">
                                <p className="flex items-center gap-1.5 text-warn font-medium">
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">Message sent, waiting for a reply</span>
                                </p>
                                <p className="text-ink-faint truncate">Their email stays hidden until they reply.</p>
                                {/* Offline and demo only: there's no real recipient to reply. */}
                                {!usingSupabase && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      recordReply(pendingMsg.id);
                                      setMessageRelayTick(t => t + 1);
                                    }}
                                    className="font-medium text-action-text hover:underline cursor-pointer"
                                  >
                                    Test only: mark as replied
                                  </button>
                                )}
                              </div>
                            ) : (
                              <p className="flex items-center gap-1.5 text-ink-faint">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                  Email hidden until they reply
                                </span>
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => setSelectedRecipientForMessage({ ...m.candidate, matchThreads: m.threads, matchScore: m.score })}
                            title="Opens a ready-made draft"
                            className="btn btn-secondary btn-sm shrink-0"
                          >
                            <Mail className="w-4 h-4" strokeWidth={1.75} />
                            <span>Message {firstName}</span>
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                  </AnimatePresence>
                </div>
                    </section>
                  ))}
                  {filteredMatches.length > visibleCount && (
                    <div className="flex justify-center">
                      <button type="button" onClick={() => setVisibleCount(v => v + PAGE)} className="btn btn-secondary">
                        Show more <span className="tabular text-ink-faint">({filteredMatches.length - visibleCount} left)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        ) : activeTab === 'profile' ? (
        /* Edit Profile: grouped sections, one save bar. */
        <div className="max-w-3xl mx-auto w-full tab-in">
          <div className="mb-5 px-1 pt-2 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-heading text-3xl text-ink">Your profile</h2>
              {isAlumniMentor && (
                <p className="mt-2 text-ink-muted leading-relaxed max-w-prose">
                  This is how Chaps find you. Keep your college, job and city current so the right people can reach you.
                </p>
              )}
            </div>
            {/* A passport stamp once the card has what others search by. */}
            {!isStudent && (profileForm._rawMeta?.undergradCollege || profileForm.college) && profileForm.location && (profileForm.grad_year || profile?.grad_year) && (
              <Stamp
                top="WESTLAKE CHAPS"
                bottom="PROFILE COMPLETE"
                center={String(profileForm.grad_year || profile?.grad_year)}
                size={96}
                className="-mt-1 -mb-3 hidden min-[420px]:block"
                label={`Profile complete, class of ${profileForm.grad_year || profile?.grad_year}`}
              />
            )}
          </div>
          <div className="card-pro overflow-hidden mb-6 pb-5">
            <ChapTrailHeader
              candidate={{
                id: profile?.user_id || profileForm.name,
                avatar: profileForm.avatar || profileForm._rawMeta?.avatar || '',
                name: profileForm.name || profile?.name || 'Your name',
                gradYear: profileForm.grad_year || profile?.grad_year,
                primarySchool: profileForm._rawMeta?.undergradCollege || profileForm.college || '',
                primaryMajor: profileForm._rawMeta?.undergradMajor || '',
                company: profileForm.company || '',
                primaryCareer: profileForm.career === 'Other' ? profileForm.other_career : (profileForm.career || ''),
                location: profileForm.location || '',
              }}
              self
              headingLevel={3}
            />
          </div>

          <AnimatePresence initial={false}>
            {profileSaveSuccess && (
              <motion.div
                key="saved"
                role="status"
                className="mb-6 flex items-center gap-2 border border-good/40 bg-sunken px-4 py-3 text-sm font-medium text-good panel"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0, transition: transition.base }}
                exit={{ opacity: 0, transition: transition.exit }}
              >
                <SuccessCheck size={20} delay={0.1} />
                <span>Profile saved</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            {isAlumniMentor && (
              <ProfileSection title="Your Chap">
                <ChapPicker
                  label="Your Chap"
                  value={profileForm.avatar}
                  seed={profile?.user_id || profile?.name}
                  onChange={(value) => setProfileForm(f => ({ ...f, avatar: value }))}
                />
              </ProfileSection>
            )}

            <ProfileSection title="About you">
              <div className="mb-6">
                <WestlakeHighlights
                  id="pf-wh"
                  showHighlight={isAlumniMentor}
                  value={{ activities: toList(profileForm.activities), classes: toList(profileForm.classes), highlight: profileForm.westlakeHighlight || '' }}
                  onChange={(v) => setProfileForm(f => ({ ...f, activities: v.activities, classes: v.classes, westlakeHighlight: v.highlight }))}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={profileForm.name || ''}
                    onChange={handleProfileFormChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Westlake class year</label>
                  <input
                    type="number"
                    name="grad_year"
                    required
                    value={profileForm.grad_year || ''}
                    onChange={handleProfileFormChange}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Where you are now</label>
                <select
                  name="flow_type"
                  value={profileForm.flow_type || 'post_schooling'}
                  onChange={handleProfileFormChange}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="post_schooling">Working</option>
                  <option value="recent">In college</option>
                  <option value="post_undergrad">In grad school</option>
                </select>
              </div>
              {(profileForm.flow_type === 'recent' || profileForm.flow_type === 'post_undergrad' || profileForm.flow_type === 'post_schooling' || profileForm.flow_type === 'established') && (
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={profileForm.email || ''}
                    onChange={handleProfileFormChange}
                    className={inputClass}
                    placeholder="you@example.com"
                  />
                </div>
              )}
            </ProfileSection>

            <ProfileSection title="Education">
              {profileForm.flow_type !== 'student' && (
                <div>
                  <label className={labelClass}>College</label>
                  <Autocomplete
                    name="college"
                    value={profileForm.college || ''}
                    onChange={handleProfileFormChange}
                    suggestions={COLLEGES}
                    placeholder="e.g. UT Austin"
                  />
                </div>
              )}
              {profileForm.flow_type === 'recent' && (
                <>
                  <div>
                    <label className={labelClass}>Major</label>
                    <Autocomplete
                      name="targetMajors"
                      value={profileForm.targetMajors || ''}
                      onChange={handleProfileFormChange}
                      suggestions={MAJORS}
                      placeholder="e.g. Finance (comma separated)"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Careers you want to explore</label>
                    <input
                      type="text"
                      name="targetCareers"
                      value={profileForm.targetCareers || ''}
                      onChange={handleProfileFormChange}
                      className={inputClass}
                      placeholder="e.g. Consulting, Investment Banking (comma separated)"
                    />
                  </div>
                </>
              )}
              {profileForm.flow_type === 'post_undergrad' && (
                <>
                  <div>
                    <label className={labelClass}>Grad school</label>
                    <select
                      name="post_grad_school"
                      value={profileForm.post_grad_school || ''}
                      onChange={handleProfileFormChange}
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="">Choose a school</option>
                      <option value="UT Austin">University of Texas at Austin</option>
                      <option value="Stanford">Stanford University</option>
                      <option value="Harvard">Harvard University</option>
                      <option value="Duke">Duke University</option>
                      <option value="UCLA">UCLA</option>
                      <option value="Yale">Yale University</option>
                      <option value="Columbia">Columbia University</option>
                      <option value="MIT">MIT</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  {profileForm.post_grad_school === 'Other' && (
                    <div>
                      <label className={labelClass}>Grad school name</label>
                      <input
                        type="text"
                        name="other_post_grad_school"
                        value={profileForm.other_post_grad_school || ''}
                        onChange={handleProfileFormChange}
                        className={inputClass}
                        placeholder="e.g. Rice University"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className={labelClass}>Program</label>
                    <select
                      name="post_grad_program"
                      value={profileForm.post_grad_program || ''}
                      onChange={handleProfileFormChange}
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="">Choose a program</option>
                      <option value="Medicine">Medicine (Med School)</option>
                      <option value="Law">Law (Law School)</option>
                      <option value="MBA">Business (MBA)</option>
                      <option value="PhD/Masters">Ph.D. / Master's Degree</option>
                      <option value="Residency">Residency / Fellowship</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  {profileForm.post_grad_program === 'Other' && (
                    <div>
                      <label className={labelClass}>Program</label>
                      <input
                        type="text"
                        name="other_post_grad_program"
                        value={profileForm.other_post_grad_program || ''}
                        onChange={handleProfileFormChange}
                        className={inputClass}
                        placeholder="e.g. Master of Science in Data Science"
                        required
                      />
                    </div>
                  )}
                </>
              )}
              {isWorkingFlow && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>First grad degree</label>
                    <input
                      type="text"
                      name="firstGrad"
                      value={profileForm.firstGrad || ''}
                      onChange={handleProfileFormChange}
                      className={inputClass}
                      placeholder="e.g. UT Austin, MBA, 2022"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Second grad degree</label>
                    <input
                      type="text"
                      name="secondGrad"
                      value={profileForm.secondGrad || ''}
                      onChange={handleProfileFormChange}
                      className={inputClass}
                      placeholder="e.g. Harvard, JD, expected 2027"
                    />
                  </div>
                </div>
              )}
            </ProfileSection>

            {isWorkingFlow && (
              <ProfileSection title="Work">
                <div>
                  <label className={labelClass}>Are you working right now?</label>
                  <select
                    name="working"
                    value={profileForm.working || ''}
                    onChange={handleProfileFormChange}
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="">Choose one</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
                {profileForm.working === 'yes' && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Company</label>
                      <input
                        type="text"
                        name="company"
                        value={profileForm.company || ''}
                        onChange={handleProfileFormChange}
                        className={inputClass}
                        placeholder="e.g. Google"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Job title</label>
                      <input
                        type="text"
                        name="career"
                        value={profileForm.career || ''}
                        onChange={handleProfileFormChange}
                        className={inputClass}
                        placeholder="e.g. Senior Software Engineer"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>City you live in</label>
                      <input
                        type="text"
                        name="location"
                        value={profileForm.location || ''}
                        onChange={handleProfileFormChange}
                        className={inputClass}
                        placeholder="e.g. Austin, TX"
                      />
                    </div>
                  </div>
                )}
              </ProfileSection>
            )}

            {isWorkingFlow && (
              <ProfileSection title="Earlier jobs">
                <JobsEditor title="Jobs before this one" jobs={profileForm.pastJobs || []} onChange={(pastJobs) => setProfileForm(f => ({ ...f, pastJobs }))} />
              </ProfileSection>
            )}

            {isWorkingFlow && (
              <ProfileSection title="What Chaps can ask you about">
                <OpenToPicker value={profileForm.openTo || []} onChange={(openTo) => setProfileForm(f => ({ ...f, openTo }))} />
              </ProfileSection>
            )}

            {isWorkingFlow && (
              <ProfileSection title="Staying in touch">
                <StayingInTouch
                  accountEmail={profileForm.email || ''}
                  value={{ ...profileForm, mailingAddress: profileForm.identity?.mailingAddress }}
                  onChange={({ mailingAddress, ...rest }) => setProfileForm(f => ({
                    ...f,
                    ...rest,
                    ...(mailingAddress !== undefined ? { identity: { ...(f.identity || {}), mailingAddress } } : {}),
                  }))}
                />
              </ProfileSection>
            )}

            <div className="sticky bottom-0 z-10 -mx-4 sm:mx-0 border-t border-rule bg-canvas/95 backdrop-blur px-4 sm:px-0 py-4 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="btn btn-primary w-full sm:w-auto"
              >
                <SwapLabel
                  state={isSavingProfile ? 'busy' : profileSaveSuccess ? 'done' : 'idle'}
                  states={{
                    idle: <><Save className="w-5 h-5" /><span>Save profile</span></>,
                    busy: <><Loader2 className={cn('w-5 h-5', isSavingProfile && 'animate-spin')} /><span>Saving…</span></>,
                    done: <>{profileSaveSuccess ? <SuccessCheck size={20} delay={0.05} /> : <span className="w-5 h-5" />}<span>Saved</span></>,
                  }}
                />
              </button>
            </div>
          </form>

          {/* Phones have no room for the theme switches in the masthead, so
              they live here, with the rest of your settings. */}
          <section aria-labelledby="appearance-title" className="sm:hidden mt-6 blk cut border-2 border-ink/80 p-5">
            <h3 id="appearance-title" className="font-heading text-xl text-ink">Appearance</h3>
            <p className="mt-1 text-sm text-ink-muted">Light or dark mode.</p>
            <ThemeControls className="mt-4" />
          </section>

          <section aria-labelledby="your-data-title" className="mt-10 border-t border-rule pt-8">
            <h3 id="your-data-title" className="font-heading text-xl text-ink">Your data</h3>
            <p className="mt-1 max-w-prose text-sm text-ink-muted">
              Download a copy of everything ChapConnect holds about you, or delete your account. See the <a href="/privacy" target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</a> for what's kept and for how long.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={handleExportData} className="btn btn-secondary">Download my data</button>
              <button type="button" onClick={handleDeleteAccount} className="btn btn-danger">Delete my account</button>
            </div>
          </section>

          {(session?.user?.id === '11111111-1111-1111-1111-111111111111' || import.meta.env.DEV || window.location.hostname.includes('vercel.app')) && (
            <section className="mt-10 border border-bad/30 p-5 sm:p-6 panel">
              <h3 className="font-heading text-lg font-semibold text-ink">Reset account</h3>
              <p className="mt-1 text-sm text-ink-muted max-w-prose">Deletes your profile and matches so you can start onboarding again. Available in development builds only.</p>
              <button
                type="button"
                onClick={() => handleResetDevMode()}
                className="btn btn-danger mt-4"
              >
                Reset account
              </button>
            </section>
          )}
        </div>
      ) : null}

      {/* HOME TAB: greeting with real stats, alumni on a similar path and the
          latest news in the main column; profile, magazine and official links
          in the side column. Phones stack them in that order. */}
      {activeTab === 'home' && (
        <div className="tab-in">

          {/* Desktop: main column and side column, then the news across the
              full width so neither column runs on alone. Phones stack main,
              side, news, then the official links: the side column flattens
              into the stack (display: contents) so the links can go last. */}
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-x-2 lg:gap-y-10">
            <div className="min-w-0 space-y-6 pt-4">
              {/* Each group gets the sections that fit what they came for. */}
              {segment === 'alum' && (
                <button type="button" onClick={() => setActiveTab('ask')} className="stripe-hover blk cutl blk-navy flex w-full items-center gap-4 p-6 text-left cursor-pointer">
                  <MessageCircleQuestion className="w-8 h-8 shrink-0 text-[#F2707F]" strokeWidth={1.5} />
                  <span className="min-w-0">
                    <Sticker tone="soft" className="block text-sm">{askWaiting > 0 ? `${askWaiting} ${askWaiting === 1 ? 'question needs' : 'questions need'} an answer` : 'Help a current Chap'}</Sticker>
                    <span className="block font-heading text-xl mt-1">Students ask alumni about college and careers.</span>
                    <span className="block text-sm text-[#D6DAE4] mt-1">Questions about your college, field or city come to you in Ask. Most answers take a few sentences.</span>
                  </span>
                  <ArrowRight className="ml-auto w-5 h-5 shrink-0 text-[#F4EEE1]" />
                </button>
              )}

              {segment === 'student' && (
                <RankList
                  id="home-colleges"
                  title="Colleges Westlake grads chose"
                  intro="Pick one to see the Chaps who went there."
                  rows={homeNums.colleges.filter(([v]) => !PLACEHOLDER_VALUES.has(v)).slice(0, 6)}
                  onPick={(college) => openFind({ college })}
                />
              )}

              {segment === 'alum' && (
                <Circles
                  matches={alumniMatches}
                  me={{ gradYear: myGradYear }}
                  onOpen={(circle) => openFind({ circle })}
                />
              )}

              <SimilarChaps
                matches={segment === 'college' && myGradYear
                  ? [...alumniMatches.filter(m => (m.candidate.gradYear || 0) < myGradYear), ...alumniMatches.filter(m => (m.candidate.gradYear || 0) >= myGradYear)]
                  : alumniMatches}
                title={segment === 'student' ? 'Alumni who can answer your questions' : segment === 'college' ? 'Alumni a few steps ahead of you' : 'Alumni like you'}
                intro={segment === 'student'
                  ? 'They went where you might go. A red diamond marks something you have in common.'
                  : segment === 'college'
                    ? 'They took the college-to-job step already. A red diamond marks something you share.'
                    : 'Each card shows high school, college and job. A red diamond marks something you have in common.'}
                onMessage={(m) => setSelectedRecipientForMessage({ ...m.candidate, matchThreads: m.threads, matchScore: m.score })}
                onView={setViewingChap}
                onSeeAll={() => openFind()}
                onEditProfile={() => setActiveTab('profile')}
              />

              {segment === 'college' && (
                <RankList
                  id="home-companies"
                  title="Where Chaps work"
                  intro="Pick a company to see the Chaps who work there."
                  rows={homeNums.companies.filter(([v]) => !PLACEHOLDER_VALUES.has(v)).slice(0, 6)}
                  onPick={(company) => openFind({ company })}
                />
              )}

            </div>

            <aside className="contents lg:block lg:space-y-2 lg:pt-4">
              {segment === 'college' && (
                <Circles
                  matches={alumniMatches}
                  me={{ gradYear: myGradYear }}
                  onOpen={(circle) => openFind({ circle })}
                  listClassName="grid gap-2 grid-cols-2 [&>li:only-child]:col-span-2"
                  className="lg:pt-6 lg:pb-4"
                />
              )}
              {segment !== 'student' && <section className="blk cutl blk-navy p-6">
                <Sticker tone="soft" className="text-sm">Alumni magazine</Sticker>
                <h2 className="mt-2 font-heading text-[22px] leading-snug">
                  The fall issue of The Chaparral Review is out
                </h2>
                <button
                  onClick={() => setActiveTab('board')}
                  className="btn btn-secondary mt-4 w-full"
                >
                  <span>Read the issue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </section>}

              {/* Official links: each row is one link */}
              <section aria-labelledby="official-links-title" className="order-last blk cut p-5">

                <h2 id="official-links-title" className="font-heading text-lg text-ink mb-3">
                  Eanes ISD &amp; Alumni Association
                </h2>
                <ul className="divide-y divide-rule overflow-hidden">
                  {[
                    {
                      term: 'Westlake Alumni Association',
                      logo: '/logos/westlake-alumni-association.png',
                      href: 'https://eaneseducationfoundation.org/alumni/',
                      desc: 'Reunions, class news and the alumni registry.',
                    },
                    {
                      term: 'Eanes ISD Website',
                      logo: '/logos/eanes-isd.png',
                      href: 'https://www.eanesisd.net/',
                      desc: 'District news, calendars and athletics.',
                    },
                    {
                      term: 'Support the Foundation',
                      logo: '/logos/eanes-education-foundation.png',
                      href: 'https://eaneseducationfoundation.org/donate/',
                      desc: 'Donations fund Eanes teachers and classrooms.',
                    },
                  ].map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-center gap-3 p-3.5 hover:bg-sunken transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action"
                      >
                        <img src={item.logo} alt="" className="h-11 w-11 shrink-0 object-contain" loading="lazy" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink leading-snug">{item.term}</span>
                          <span className="block text-xs text-ink-muted mt-0.5">{item.desc}</span>
                        </span>
                        <ExternalLink className="w-4 h-4 shrink-0 text-ink-faint group-hover:text-action-text transition-colors" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>

            {newsPosts.length > 0 && (
              <section aria-labelledby="latest-news-title" className="lg:col-span-2">
                  <div className="flex items-end justify-between gap-4 px-1 pb-3.5">
                    <h2 id="latest-news-title" className="font-heading text-[26px] leading-tight text-ink">
                      Alumni news
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('board')}
                      className="shrink-0 flex items-center gap-1.5 text-sm font-medium text-action-text hover:underline cursor-pointer"
                    >
                      <span>All stories</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {newsPosts.slice(0, 3).map((post, i) => (
                      <motion.li
                        key={post.id}
                        variants={fadeUp}
                        custom={staggerDelay(i)}
                        initial={reduceMotion ? false : 'hidden'}
                        whileInView="show"
                        viewport={{ once: true, amount: 0.2 }}
                        className="stripe-hover blk cut group relative flex flex-col overflow-hidden"
                      >
                        <div className="aspect-[16/9] overflow-hidden bg-sunken">
                          <img src={artFor(post)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                        </div>
                        <div className="flex flex-1 flex-col gap-1.5 p-4">
                          <p className="text-xs">
                            <Sticker tone="flat" className="text-[13px]">{post.category}</Sticker>
                            <span className="ml-3 text-ink-faint">{post.date}</span>
                          </p>
                          <h3 className="font-heading text-lg text-ink leading-snug line-clamp-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab('board')}
                              className="text-left cursor-pointer after:absolute after:inset-0 focus-visible:outline-none"
                            >
                              {post.title}
                            </button>
                          </h3>
                        </div>
                      </motion.li>
                    ))}
                  </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {/* ALUMNI NEWS TAB */}
      {activeTab === 'board' && (
        <MessageBoard />
      )}

      {activeTab === 'groups' && (
        <GroupsView
          matches={alumniMatches}
          joined={profileForm.groups || []}
          canJoin={!isStudent}
          profile={profile}
          onToggleJoin={toggleGroup}
          onMessage={(m) => setSelectedRecipientForMessage({ ...m.candidate, matchThreads: m.threads, matchScore: m.score })}
        />
      )}

      {/* Mounted whenever possible so the waiting count shows on the tab. */}
      {profile && (
        <div hidden={activeTab !== 'ask'}>
          <AskChap
            profile={profile}
            isStudent={isStudent}
            candidates={alumniMatches.map(m => m.candidate)}
            me={{
              id: profile.id || profile.user_id,
              name: profile.name,
              gradYear: profile.grad_year,
              primaryCareer: profile.career || '',
              company: profile.company || '',
              contact: profileForm.contactInfo || profile.email || '',
              avatar: profileForm.avatar || '',
            }}
            onCountChange={onAskCounts}
            onViewChap={viewChapById}
          />
        </div>
      )}

      <MemberProfile
        member={viewingChap}
        onClose={() => setViewingChap(null)}
        onMessage={(m) => setSelectedRecipientForMessage({ ...m.candidate, matchThreads: m.threads, matchScore: m.score })}
      />

      {/* Recipient Message Modal */}
      {/* Always mounted so the dialog can animate out after it's closed. */}
      {(() => {
        const draft = selectedRecipientForMessage
          ? generateAlumniOutreachDraft(profile || {}, selectedRecipientForMessage, selectedRecipientForMessage.matchThreads || [])
          : null;

        return (
          <SendMessageModal
            isOpen={Boolean(selectedRecipientForMessage)}
            onClose={() => setSelectedRecipientForMessage(null)}
            recipient={selectedRecipientForMessage}
            currentUser={session}
            defaultSubject={draft?.subject}
            defaultBody={draft?.body}
            onSent={() => setMessageRelayTick(t => t + 1)}
          />
        );
      })()}
      </main>
      </div>
      <HillsFooter navClear />
      <BottomNav active={activeTab} onChange={setActiveTab} items={NAV_ITEMS(askWaiting + askFresh)} />
    </div>
  );
}

// One titled group of fields on the Edit Profile tab.
function ProfileSection({ title, children }) {
  return (
    <section className="blk cut border-2 border-ink/80 p-5 sm:p-6">
      <h3 className="font-heading text-xl text-ink mb-5">{title}</h3>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

// The five-tab structure from the redesign, plus Groups: Home, Find, Groups, Ask, News, You.
function NAV_ITEMS(askCount) {
  return [
    { key: 'home', label: 'Home', Icon: Home },
    { key: 'matches', label: 'Find', Icon: FolderHeart },
    { key: 'groups', label: 'Groups', Icon: Users },
    { key: 'ask', label: askCount > 0 ? `Ask (${askCount})` : 'Ask', Icon: MessageCircleQuestion },
    { key: 'board', label: 'News', Icon: Newspaper },
    { key: 'profile', label: 'You', Icon: User },
  ];
}

// Phone navigation: a cream bar along the bottom, a small red ridge over the
// current tab, as on the redesign's phone profile.
function BottomNav({ items, active, onChange }) {
  return (
    <nav aria-label="Sections" className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-canvas border-t-2 border-ink pb-[env(safe-area-inset-bottom)]">
      {/* The roadrunner runs in the strip above the icons. */}
      <NavRunner active={active} className="top-[3px]" />
      <ul className="grid grid-cols-6">
        {items.map(({ key, label, Icon }) => {
          const cur = key === active;
          return (
            <li key={key} data-nav={key}>
              <button
                type="button"
                onClick={() => onChange(key)}
                aria-current={cur ? 'page' : undefined}
                className={`relative flex w-full min-h-[74px] flex-col items-center justify-center gap-1 pt-5 text-[12px] font-bold cursor-pointer ${cur ? 'text-ink' : 'text-ink-muted'}`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={cur ? 2.1 : 1.75} />
                <span className="truncate max-w-full px-0.5">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
