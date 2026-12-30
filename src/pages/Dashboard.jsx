import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { transition } from '../lib/motion';
import SuccessCheck from '../components/motion/SuccessCheck';
import SwapLabel from '../components/motion/SwapLabel';
import { supabase, signOutToWelcome, usingSupabase, isAnonymousSession } from '../utils/supabaseClient';
import { LEGAL } from '../legal/legalConfig';
import Autocomplete from '../components/Autocomplete';
import { 
  Save, 
  Plus, 
  Loader2, 
  Trash2, 
  User,
  FolderHeart,
  Home,
  LogOut,
  Newspaper,
  Users,
  MessageCircleQuestion,
} from 'lucide-react';
import { cn } from '../utils/cn';
import TabBar from '../components/ui/TabBar';
import { JacketStripe, HillsFooter } from '../components/hills';
import { Stamp } from '../components/hills/motifs';
import HomeView from '../components/home/HomeView';
import FindView from '../components/find/FindView';
import { FIND_START } from '../utils/findSearch';
import ChapTrailHeader from '../components/hills/ChapTrailHeader';
import { COLLEGES, MAJORS } from '../utils/colleges';
import { findAlumniMatches } from '../utils/alumniMatchingEngine';
import MessageBoard from '../components/MessageBoard';
import SendMessageModal from '../components/SendMessageModal';
import LegalLinks from '../components/LegalLinks';
import MemberProfile from '../components/MemberProfile';
import NavRunner from '../components/NavRunner';
import OpenToPicker from '../components/OpenToPicker';
import JobsEditor from '../components/JobsEditor';
import WestlakeHighlights from '../components/WestlakeHighlights';
import { toList } from '../utils/westlakeHighlights';
import StayingInTouch from '../components/StayingInTouch';
import GroupsView from '../components/GroupsView';
import AskChap from '../components/AskChap';
import { getBoardPosts, initMessageBoard } from '../utils/messageBoardStore';
import ChapAvatar from '../components/ChapAvatar';
import ChapPicker from '../components/ChapPicker';
import ChapLogo from '../components/ChapLogo';
import ThemeControls from '../components/ui/ThemeControls';

// How many ranked alumni to pull for the matching tab's filters (the home
// column shows the top few of the same list).
// The whole directory is scored once, so search and filters cover everyone.
const MATCH_POOL = 5000;
import { recordReply } from '../utils/messageRelayStore';
import { useShared } from '../lib/useShared';
import { isStudentProfile } from '../utils/studentPrivacy';

export default function Dashboard({ session }) {
  // The open tab lives in the URL (?tab=matches|board|profile; Home has none),
  // so refresh, Back and shared links all land on the same section.
  const [searchParams, setSearchParams] = useSearchParams();
  const TAB_KEYS = ['home', 'matches', 'board', 'profile', 'groups', 'ask'];
  const activeTab = TAB_KEYS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'home';
  // A group to open straight away on the Groups tab, from its card on Home.
  const [groupToOpen, setGroupToOpen] = useState(null);
  const setActiveTab = (key) => {
    setGroupToOpen(null);
    if (key === activeTab) return;
    setSearchParams(key === 'home' ? {} : { tab: key });
    window.scrollTo({ top: 0 });
  };
  const [matches, setMatches] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Alumni-to-alumni matching state
  const [alumniMatches, setAlumniMatches] = useState([]);
  // An empty list means nobody only once it has loaded without a problem.
  const [matchesLoaded, setMatchesLoaded] = useState(false);
  const [matchesFailed, setMatchesFailed] = useState(false);
  const [find, setFind] = useState(FIND_START); // your search on Find, kept while you look at other tabs
  const [newsPosts, setNewsPosts] = useState([]);
  // The masthead's shadow fades in once the page has scrolled under it.
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8));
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
  const viewChapById = (c) => setViewingChap(people.find(m => String(m.candidate.id) === String(c.id)) || { candidate: c });
  const [, setMessageRelayTick] = useState(0);
  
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
  // Students, and anyone under 18, ask on the public Ask page instead of
  // writing to someone directly.
  const asksOnly = isStudentProfile(profile);
  const { me, people } = useShared(profile, alumniMatches);
  const writeTo = (m) => setSelectedRecipientForMessage({ ...m.candidate, draft: m.common?.draft?.() || '' });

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
    let failed = false;
    try {
      const results = await findAlumniMatches(targetProfile, { limit: MATCH_POOL, onProblem: () => { failed = true; } });
      setAlumniMatches(results);
    } catch (err) {
      console.error("Failed to run alumni matching:", err);
      failed = true;
    } finally {
      setMatchesFailed(failed);
      setMatchesLoaded(true);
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
      let failed = false;
      findAlumniMatches(targetProfile, { limit: MATCH_POOL, onProblem: () => { failed = true; } }).then(results => {
        if (active) setAlumniMatches(results);
      }).catch(err => {
        console.error("Failed to run alumni matching:", err);
        failed = true;
      }).finally(() => {
        if (!active) return;
        setMatchesFailed(failed);
        setMatchesLoaded(true);
      });
    }
    return () => { active = false; };
  }, [loading, profile, profileForm, isStudent, alumniMatches.length, loadingAlumniMatches]);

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

  // Joins or leaves a group. Shows at once, and goes back if it didn't save.
  const toggleGroup = async (id) => {
    const before = { groups: profileForm.groups || [], _rawMeta: profileForm._rawMeta || {} };
    const groups = before.groups.includes(id) ? before.groups.filter(g => g !== id) : [...before.groups, id];
    // Some older profiles keep a plain program name here; it moves inside.
    const plain = String(profile?.post_grad_program || '').trim();
    const meta = { ...(plain && !plain.startsWith('{') ? { program: plain } : {}), ...before._rawMeta, groups };
    setProfileForm(f => ({ ...f, groups, _rawMeta: meta }));
    const { error } = await supabase.from('user_profiles')
      .update({ post_grad_program: JSON.stringify(meta) })
      .eq('user_id', session.user.id);
    if (error) {
      console.error('Failed to save group membership:', error);
      setProfileForm(f => ({ ...f, ...before }));
    }
    return !error;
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
    } else if (Object.keys(profileForm._rawMeta || {}).length) {
      // Details without a field on this form (age, groups, cities) stay as they are.
      finalPostGradProgram = JSON.stringify(profileForm._rawMeta);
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
      location: profileForm.location || null, // where you live, working or not
      company: isAlumniFlow && profileForm.working !== 'yes' ? null : (profileForm.company || null),
      career: isAlumniFlow
        ? (profileForm.working === 'yes' ? (profileForm.career || null) : null)
        : (profileForm.career === 'Other' ? profileForm.other_career : (profileForm.career || null)),
      // Saving an alum profile is what lists you in Find.
      post_grad_school: isAlumniFlow ? 'ALUMNI_METADATA' : profileForm.post_grad_school === 'Other' ? profileForm.other_post_grad_school : (profileForm.post_grad_school || null),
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

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="masthead sticky top-0 z-30 navy-field" data-scrolled={scrolled ? 'true' : undefined}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="h-px bg-on-navy/50 mt-2" aria-hidden="true" />
          <div className="flex h-16 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-[12px] min-w-0 [overflow:clip] [overflow-clip-margin:4px] cursor-pointer"
              aria-label="ChapConnect home"
            >
              <ChapLogo onNavy className="h-[36px] sm:h-10 w-auto shrink-0" title="" />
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
                aria-label="Log out"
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

      {/* Stays mounted, so a half-written message survives a look at another tab. */}
      <div className="flex-1" hidden={activeTab !== 'home'}>
        <HomeView
          session={session}
          profile={profile}
          matches={alumniMatches}
          // Stays loaded during a refresh, so Home keeps what you're writing.
          loaded={matchesLoaded && !(matchesFailed && loadingAlumniMatches)}
          failed={matchesFailed}
          onRetry={runAlumniMatching}
          active={activeTab === 'home'}
          groups={profileForm.groups || []}
          news={newsPosts}
          onToggleGroup={toggleGroup}
          onOpenGroup={(id) => { setActiveTab('groups'); setGroupToOpen(id); }}
          onTab={setActiveTab}
          onSent={() => setMessageRelayTick(t => t + 1)}
        />
      </div>
      <div className="flex-1 bg-[var(--wall)]" hidden={activeTab === 'home'}>
      <main className="w-full max-w-[1400px] mx-auto overflow-x-clip px-3 sm:px-6 lg:px-10 py-6 sm:py-8 pb-10">

      {activeTab === 'matches' ? (
        <FindView
          people={people}
          me={me}
          userId={session?.user?.id || 'local_user'}
          loading={!matchesLoaded || loadingAlumniMatches}
          failed={matchesFailed}
          onRetry={runAlumniMatching}
          kept={find}
          onLeave={setFind}
          asksOnly={asksOnly}
          onOpen={setViewingChap}
          onMessage={writeTo}
          onAsk={() => setActiveTab('ask')}
          onEditProfile={() => setActiveTab('profile')}
          // Offline only: there's no real recipient to reply.
          onTestReply={usingSupabase ? undefined : (id) => { recordReply(id); setMessageRelayTick(t => t + 1); }}
        />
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

      {/* ALUMNI NEWS TAB */}
      {activeTab === 'board' && (
        <MessageBoard />
      )}

      {activeTab === 'groups' && (
        <GroupsView
          matches={people}
          userId={session?.user?.id || 'local_user'}
          loading={!matchesLoaded && !matchesFailed}
          joined={profileForm.groups || []}
          startWith={groupToOpen}
          canJoin={!asksOnly}
          profile={profile}
          onToggleJoin={toggleGroup}
          onMessage={asksOnly ? undefined : writeTo}
        />
      )}

      {/* Mounted whenever possible so the waiting count shows on the tab. */}
      {profile && (
        <div hidden={activeTab !== 'ask'}>
          <AskChap
            profile={profile}
            isStudent={asksOnly}
            candidates={alumniMatches.map(m => m.candidate)}
            me={{
              id: profile.id || profile.user_id,
              name: profile.name,
              gradYear: profile.grad_year,
              isGrad: !isStudent, // a new graduate under 18 answers by class year too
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
        userId={session?.user?.id || 'local_user'}
        onClose={() => setViewingChap(null)}
        onMessage={asksOnly ? undefined : writeTo}
      />

      {/* Recipient Message Modal */}
      {/* Always mounted so the dialog can animate out after it's closed. */}
      {(() => {
        const draft = selectedRecipientForMessage?.draft;
        const signature = [profile?.name, profile?.grad_year && `class of ${profile.grad_year}`].filter(Boolean).join(', ');

        return (
          <SendMessageModal
            isOpen={Boolean(selectedRecipientForMessage)}
            onClose={() => setSelectedRecipientForMessage(null)}
            recipient={selectedRecipientForMessage}
            currentUser={session}
            senderName={profile?.name}
            asStudent={asksOnly}
            defaultSubject={profile?.name ? `${profile.name}, from Westlake` : undefined}
            defaultBody={draft && signature ? `${draft}\n\n${signature}` : draft}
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
