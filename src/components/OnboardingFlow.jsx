import { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { transition } from '../lib/motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';
import Autocomplete from './Autocomplete';
import OpenToPicker from './OpenToPicker';
import JobsEditor from './JobsEditor';
import WestlakeHighlights from './WestlakeHighlights';
import StayingInTouch from './StayingInTouch';
import LegalLinks from './LegalLinks';
import ChapPicker from './ChapPicker';
import ChapLogo from './ChapLogo';
import ThemeControls from './ui/ThemeControls';
import { PosterArt } from './hills';
import ChapRoad from './ChapRoad';
import { randomAvatar } from '../utils/chapAvatar';
import { COLLEGES, MAJORS } from '../utils/colleges';


export default function OnboardingFlow({ session }) {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {};

  // The email from the welcome screen, or a real Google account's. When we have
  // one, the profile steps don't ask for it again.
  const sessionEmail = session?.user?.email || '';
  const knownEmail = state.email || (sessionEmail.endsWith('@chapconnect.local') ? '' : sessionEmail);

  const [step, setStep] = useState(1);
  // Both preferences start ticked; people untick what they don't want.
  const [formData, setFormData] = useState({
    contactConsent: true,
    newsletterConsent: true,
    ...(knownEmail ? { email: knownEmail } : {}),
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dir, setDir] = useState(1); // 1 = forward, -1 = back (drives slide direction)

  // Grad year drives which flow the onboarding runs. When someone arrives via
  // Google sign-in we only have their name, so grad year / flow are collected in
  // a first step here (stateful) instead of on the welcome screen.
  // All onboarding users create alumni profiles
  // A class counts as graduated from June of its year, so in autumn 2026 the
  // first class still at Westlake is 2027. Students get a short intake;
  // graduates get the alumni profile.
  const now = new Date();
  const latestGraduatedClass = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  const computeFlow = (yr) => {
    const y = parseInt(yr, 10);
    if (!y) return null;
    return y > latestGraduatedClass ? 'student' : 'post_college';
  };
  const sourceName = state.name || session?.user?.user_metadata?.full_name || '';
  const [firstName, setFirstName] = useState(sourceName.split(' ')[0] || '');
  const [lastName, setLastName] = useState(sourceName.split(' ').slice(1).join(' '));
  const [nickname, setNickname] = useState('');
  // Profile picture: a red or blue mascot Chap, picked on the name step.
  const [avatar, setAvatar] = useState(() => randomAvatar());
  // Age range (asked at sign-up so under-13s are turned away and 13-17s get
  // the protections in the Privacy Policy) and agreement to the Terms.
  const [ageBand, setAgeBand] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [openTo, setOpenTo] = useState([]);
  const [pastJobs, setPastJobs] = useState([]);
  const [activities, setActivities] = useState([]);
  // Alumni pick their Westlake highlights on their own step; students pick
  // activities on the name step.
  const [classes, setClasses] = useState([]);
  const [highlight, setHighlight] = useState('');
  const [identity, setIdentity] = useState({});
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [gradYear, setGradYear] = useState(state.gradYear || '');
  const [flow, setFlow] = useState(state.flow || null);

  // What the app calls you. A nickname wins over the legal first name, because
  // every greeting in the product reads the first token of this.
  const name = [nickname.trim() || firstName.trim(), lastName.trim()]
    .filter(Boolean)
    .join(' ');

  // Need either welcome-screen state or a signed-in session to onboard.
  if (!location.state && !session?.user?.id) return <Navigate to="/" replace />;
  const handleNext = () => { setDir(1); setStep(s => s + 1); };
  const handlePrev = () => { setDir(-1); setStep(s => Math.max(1, s - 1)); };
  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  // Repeatable "education beyond undergrad" entries.
  const gradPrograms = formData.gradPrograms || [];
  const addGradProgram = () => setFormData({ ...formData, gradPrograms: [...gradPrograms, { school: '', degree: '', year: '' }] });
  const updateGradProgram = (i, field, val) =>
    setFormData({ ...formData, gradPrograms: gradPrograms.map((g, idx) => idx === i ? { ...g, [field]: val } : g) });
  const removeGradProgram = (i) =>
    setFormData({ ...formData, gradPrograms: gradPrograms.filter((_, idx) => idx !== i) });

  // Repeatable undergrad majors (double majors). Saved as one comma-separated
  // `major`, the same shape the Autocomplete already understands.
  const majors = formData.majors || [formData.major || ''];
  const updateMajor = (i, val) => setFormData({ ...formData, majors: majors.map((m, idx) => idx === i ? val : m) });
  const addMajor = () => setFormData({ ...formData, majors: [...majors, ''] });
  const removeMajor = (i) => setFormData({ ...formData, majors: majors.filter((_, idx) => idx !== i) });
  const majorValue = majors.map(m => m.trim()).filter(Boolean).join(', ') || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const toArray = (str) => str ? str.split(',').map(s => s.trim()) : null;

    let profileData;

    // ALUMNI FLOW (grad year <= 2023): everyone enters undergrad, then any
    // education beyond it, then whether/where they work. Stored as flow_type
    // 'post_schooling' so the alumnus surfaces as a mentor, with the richer
    // details serialized into post_grad_program (alumniMeta).
    if (flow === 'post_college') {
      const contactPlatform = formData.contactPlatform === 'Other'
        ? formData.otherContactPlatform
        : (formData.contactPlatform || null);

      // Further education beyond undergrad (repeatable {school, degree} entries).
      const gradPrograms = (formData.gradPrograms || [])
        .filter(g => (g.school && g.school.trim()) || (g.degree && g.degree.trim()))
        .map(g => ({ school: (g.school || '').trim(), degree: (g.degree || '').trim(), year: String(g.year || '').trim() || null }));

      const asLabel = (g) => [g.degree ? `${g.school} (${g.degree})` : g.school, g.year].filter(Boolean).join(', ');
      const isWorking = formData.working === 'yes';

      const alumniMeta = JSON.stringify({
        status: isWorking ? 'working' : 'not_working',
        working: isWorking,
        undergradCollege: formData.college || null,
        undergradMajor: majorValue,
        education: gradPrograms,                     // full list beyond undergrad
        firstGrad: gradPrograms[0] ? asLabel(gradPrograms[0]) : null,   // legacy display
        secondGrad: gradPrograms[1] ? asLabel(gradPrograms[1]) : null,  // legacy display
        contactPlatform,
        contactInfo: formData.contactInfo || null,
        newsletterConsent: !!formData.newsletterConsent,
        contactConsent: !!formData.contactConsent,
        avatar,
        ageBand,
        termsAcceptedAt: new Date().toISOString(),
        openTo,
        westlakeHighlight: highlight.trim() || null,
        jobs: [
          ...(isWorking && (formData.company || formData.career)
            ? [{ company: formData.company || '', role: formData.career || '', location: formData.location || '', current: true }]
            : []),
          ...pastJobs.filter(j => j.company || j.role).map(j => ({ ...j, current: false })),
        ],
        // LinkedIn is one of the reach options rather than its own question.
        linkedin: formData.contactPlatform === 'LinkedIn' ? (formData.contactInfo || null) : null,
      });

      profileData = {
        name,
        grad_year: gradYear,
        flow_type: 'post_schooling',
        email: formData.email || null,
        college: formData.college || null,           // undergrad
        major: majorValue,                           // undergrad major(s)
        career: isWorking ? (formData.career || null) : null,   // position
        high_school_activities: activities.length ? activities : null,
        target_colleges: null,
        target_majors: null,
        target_careers: null,
        favorite_classes: classes.length ? classes : null,
        location: formData.location || null,
        company: isWorking ? (formData.company || null) : null, // where
        post_grad_school: 'ALUMNI_METADATA',
        post_grad_program: alumniMeta,
        user_id: session?.user?.id || null
      };
    } else {
      const finalFlowType = flow;
      const finalPostGradSchool = formData.postGradSchool === 'Other'
        ? formData.otherPostGradSchool
        : (formData.postGradSchool || null);

      const finalPostGradProgram = formData.postGradProgram === 'Other'
        ? formData.otherPostGradProgram
        : (formData.postGradProgram || null);

      const finalIndustry = formData.industry === 'Other'
        ? formData.otherIndustry
        : (formData.industry || null);

      // Only working (post_schooling) and established are alumni mentors who use serialized alumniMeta
      const isAlumniFlow = finalFlowType === 'post_schooling' || finalFlowType === 'established';

      const contactPlatform = formData.contactPlatform === 'Other'
        ? formData.otherContactPlatform
        : (formData.contactPlatform || null);

      const alumniMeta = isAlumniFlow ? JSON.stringify({
        firstGrad: formData.firstGrad || null,
        secondGrad: formData.secondGrad || null,
        industry: finalIndustry,
        contactPlatform,
        contactInfo: formData.contactInfo || null
      }) : null;

      // Recent alumni (still in undergrad) store their optional social media here.
      const recentContact = (finalFlowType === 'recent' && (contactPlatform || formData.contactInfo))
        ? JSON.stringify({ contactPlatform, contactInfo: formData.contactInfo || null })
        : null;

      profileData = {
        name,
        grad_year: gradYear,
        flow_type: finalFlowType,
        email: formData.email || null,
        college: formData.college || null,
        major: formData.major || formData.targetMajors || null,
        career: formData.career || null, // Saves the job title / role / position
        high_school_activities: activities.length ? activities : null,
        target_colleges: toArray(formData.targetColleges),
        target_majors: toArray(formData.targetMajors),
        target_careers: toArray(formData.targetCareers),
        favorite_classes: toArray(formData.classes),
        location: formData.location || null,
        company: formData.company || null,
        post_grad_school: isAlumniFlow ? 'ALUMNI_METADATA' : finalPostGradSchool,
        post_grad_program: isAlumniFlow ? alumniMeta : (finalFlowType === 'recent' ? recentContact : finalPostGradProgram),
        user_id: session?.user?.id || null
      };
    }

    if (flow === 'student') {
      profileData = {
        name,
        grad_year: gradYear,
        flow_type: 'student',
        email: formData.email || null,
        location: formData.location || null,
        target_colleges: toArray(formData.targetColleges),
        target_majors: toArray(formData.targetMajors),
        target_careers: toArray(formData.targetCareers),
        high_school_activities: activities.length ? activities : null,
        favorite_classes: classes.length ? classes : null,
        post_grad_program: JSON.stringify({ avatar, ageBand, termsAcceptedAt: new Date().toISOString(), targetCities: (toArray(formData.targetCities) || []).filter(Boolean) }),
        user_id: session?.user?.id || null,
      };
    }

    const { error } = await supabase
      .from('user_profiles')
      .upsert([profileData], { onConflict: 'user_id' });

    // The mailing address goes in its own column, outside the profile details
    // other Chaps can load. If that column has not been added yet, skip it.
    if (!error && identity.mailingAddress && session?.user?.id) {
      const { error: addrErr } = await supabase.from('user_profiles')
        .update({ mailing_address: identity.mailingAddress })
        .eq('user_id', session.user.id);
      if (addrErr) console.warn('[onboarding] mailing_address not saved; run supabase/alumni_platform.sql', addrErr.message);
    }

    if (error) {
      console.error('Error saving profile:', error);
      alert("We couldn't save your profile, so other Chaps can't find you yet. Check your connection, then save it from the You tab.");
    } else {
      localStorage.removeItem('dev_profile_reset');
    }

    setIsSubmitting(false);
    navigate(flow === 'student' ? '/dashboard?tab=ask' : '/dashboard');
  };

  const inputClass = "input";
  const labelClass = "label";

  const renderFields = () => {
    if (flow === 'post_college') {

      // STEP 1: Westlake involvements and classes (required), plus an optional highlight
      if (step === 1) {
        return (
          <div className="space-y-4">
            <p className="text-ink-muted text-sm">
              Use this to find friends and other similar Chaps!
            </p>
            <WestlakeHighlights
              dense
              id="ob-wh"
              value={{ activities, classes, highlight }}
              onChange={(v) => { setActivities(v.activities); setClasses(v.classes); setHighlight(v.highlight); }}
            />
          </div>
        );
      }

      // STEP 2: Undergrad (required for everyone)
      if (step === 2) {
        return (
          <div className="space-y-5">
            {!knownEmail && (
              <div>
                <label className={labelClass}>Email</label>
                <input name="email" type="email" required onChange={handleChange} value={formData.email || ''} className={inputClass} placeholder="you@example.com" />
              </div>
            )}
            <div>
              <label className={labelClass}>College</label>
              <Autocomplete name="college" required onChange={handleChange} value={formData.college || ''} suggestions={COLLEGES} placeholder="e.g. UT Austin" />
            </div>
            <div className="space-y-3">
              <label className={labelClass}>Major</label>
              {majors.map((m, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1">
                    <Autocomplete name={`major-${i}`} onChange={(e) => updateMajor(i, e.target.value)} value={m} suggestions={MAJORS} placeholder={i === 0 ? 'e.g. Computer Science' : 'Second major'} />
                  </div>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => removeMajor(i)}
                      className="text-bad text-xs font-medium tracking-wide hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addMajor}
                className="w-full py-3 border border-dashed border-rule-strong text-ink-muted font-medium tracking-wide text-sm hover:border-ink hover:text-ink transition-colors cursor-pointer"
              >
                + Add another major
              </button>
            </div>
          </div>
        );
      }

      // STEP 3: Anything beyond undergrad (optional, repeatable)
      if (step === 3) {
        return (
          <div className="space-y-5">
            <p className="text-ink-muted font-medium text-sm">
              Add any graduate degrees you have or are pursuing. Skip this if not.
            </p>
            {gradPrograms.length === 0 && (
              <p className="text-ink-faint font-medium text-sm">No grad degrees added.</p>
            )}
            {gradPrograms.map((g, i) => (
              <div key={i} className="border border-rule bg-sunken p-4 space-y-3 relative panel">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium tracking-wide text-ink-faint">Degree {i + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeGradProgram(i)}
                    className="text-bad text-xs font-medium tracking-wide hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                <div>
                  <label htmlFor={`gp-school-${i}`} className={labelClass}>Grad school</label>
                  <Autocomplete
                    id={`gp-school-${i}`}
                    name={`gp-school-${i}`}
                    value={g.school}
                    onChange={(e) => updateGradProgram(i, 'school', e.target.value)}
                    suggestions={COLLEGES}
                    placeholder="e.g. Harvard Business School"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                  <div>
                    <label htmlFor={`gp-degree-${i}`} className={labelClass}>Degree</label>
                    <input
                      id={`gp-degree-${i}`}
                      type="text"
                      value={g.degree}
                      onChange={(e) => updateGradProgram(i, 'degree', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. MBA, JD, MD, MS"
                    />
                  </div>
                  <div>
                    <label htmlFor={`gp-year-${i}`} className={labelClass}>Grad year</label>
                    <input
                      id={`gp-year-${i}`}
                      type="number"
                      inputMode="numeric"
                      min="1950"
                      max={new Date().getFullYear() + 8}
                      value={g.year || ''}
                      onChange={(e) => updateGradProgram(i, 'year', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 2022"
                    />
                  </div>
                </div>
                <p className="-mt-1 text-sm text-ink-faint">Still in the program? Use the year you expect to finish.</p>
              </div>
            ))}
            <button
              type="button"
              onClick={addGradProgram}
              className="w-full py-3 border border-dashed border-rule-strong text-ink-muted font-medium tracking-wide text-sm hover:border-ink hover:text-ink transition-colors cursor-pointer"
            >
              + Add {gradPrograms.length > 0 ? 'another ' : ''}degree
            </button>
          </div>
        );
      }

      // STEP 5: How to reach you, what you'd like, and a private mailing address
      if (step === 5) {
        return (
          <StayingInTouch
            accountEmail={formData.email || knownEmail}
            value={{ ...formData, mailingAddress: identity.mailingAddress }}
            onChange={({ mailingAddress, ...rest }) => {
              if (mailingAddress !== undefined) setIdentity((i) => ({ ...i, mailingAddress }));
              if (Object.keys(rest).length) setFormData((f) => ({ ...f, ...rest }));
            }}
          />
        );
      }

      // STEP 4: Work
      const isWorking = formData.working === 'yes';
      return (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>Are you working right now?</label>
            <select name="working" required onChange={handleChange} value={formData.working || ''} className="input cursor-pointer">
              <option value="">Choose one</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>

          {isWorking && (
            <>
              <div>
                <label className={labelClass}>Company</label>
                <input name="company" type="text" required onChange={handleChange} value={formData.company || ''} className={inputClass} placeholder="e.g. Google" />
              </div>
              <div>
                <label className={labelClass}>Job title</label>
                <input name="career" type="text" required onChange={handleChange} value={formData.career || ''} className={inputClass} placeholder="e.g. Senior Software Engineer" />
              </div>
            </>
          )}

          <div className="pt-4 border-t border-rule">
            <JobsEditor jobs={pastJobs} onChange={setPastJobs} />
          </div>

        </div>
      );
    }

    if (flow === 'established') {
      if (step === 1) {
        return (
          <div className="space-y-5">
            {!knownEmail && (
              <div>
                <label className={labelClass}>Email</label>
                <input name="email" type="email" required onChange={handleChange} value={formData.email || ''} className={inputClass} placeholder="you@example.com" />
              </div>
            )}
            <div>
              <label className={labelClass}>College</label>
              <Autocomplete name="college" onChange={handleChange} value={formData.college || ''} suggestions={COLLEGES} placeholder="e.g. UT Austin" />
            </div>
            <div>
              <label className={labelClass}>Major</label>
              <Autocomplete name="major" onChange={handleChange} value={formData.major || ''} suggestions={MAJORS} placeholder="e.g. Computer Science" />
            </div>
          </div>
        );
      } else if (step === 2) {
        return (
          <div className="space-y-5">
            <div>
              <label className={labelClass}>City you live in</label>
              <input name="location" type="text" required onChange={handleChange} value={formData.location || ''} className={inputClass} placeholder="e.g. Austin, TX" />
            </div>
            <div>
              <label className={labelClass}>Field</label>
              <select 
                name="industry" 
                required 
                onChange={handleChange} 
                value={formData.industry || ''} 
                className="input cursor-pointer"
              >
                <option value="">Choose a field</option>
                <option value="Technology">Technology</option>
                <option value="Finance">Finance</option>
                <option value="Consulting">Consulting</option>
                <option value="Healthcare">Healthcare & Biotech</option>
                <option value="Education">Education</option>
                <option value="Marketing">Marketing & Advertising</option>
                <option value="Law">Law & Legal Services</option>
                <option value="Engineering">Engineering / Operations</option>
                <option value="Real Estate">Real Estate</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {formData.industry === 'Other' && (
              <div>
                <label className={labelClass}>Field name</label>
                <input name="otherIndustry" type="text" required onChange={handleChange} value={formData.otherIndustry || ''} className={inputClass} placeholder="e.g. Renewable Energy" />
              </div>
            )}
            <div>
              <label className={labelClass}>Job title</label>
              <input name="career" type="text" required onChange={handleChange} value={formData.career || ''} className={inputClass} placeholder="e.g. Senior Software Engineer" />
            </div>
            <div>
              <label className={labelClass}>Company (optional)</label>
              <input name="company" type="text" onChange={handleChange} value={formData.company || ''} className={inputClass} placeholder="e.g. Google" />
            </div>
          </div>
        );
      } else {
        return (
          <div className="space-y-5">
            <div>
              <label className={labelClass}>First grad school (if finished)</label>
              <input name="firstGrad" type="text" onChange={handleChange} value={formData.firstGrad || ''} className={inputClass} placeholder="e.g. Stanford University (MS)" />
            </div>
            <div>
              <label className={labelClass}>Second grad school (if finished)</label>
              <input name="secondGrad" type="text" onChange={handleChange} value={formData.secondGrad || ''} className={inputClass} placeholder="e.g. Harvard Business School (MBA)" />
            </div>
            <div>
              <label className={labelClass}>Best way to reach you</label>
              <select 
                name="contactPlatform" 
                required 
                onChange={handleChange} 
                value={formData.contactPlatform || ''} 
                className="input cursor-pointer"
              >
                <option value="">Choose one</option>
                <option value="Email">Email</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Instagram">Instagram</option>
                <option value="Phone">Phone / Text</option>
                <option value="Twitter">Twitter / X</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {formData.contactPlatform === 'Other' && (
              <div>
                <label className={labelClass}>Platform name</label>
                <input name="otherContactPlatform" type="text" required onChange={handleChange} value={formData.otherContactPlatform || ''} className={inputClass} placeholder="e.g. Slack" />
              </div>
            )}
            <div>
              <label className={labelClass}>Username, link or email</label>
              <input name="contactInfo" type="text" required onChange={handleChange} value={formData.contactInfo || ''} className={inputClass} placeholder="e.g. linkedin.com/in/username" />
            </div>
            <OpenToPicker value={openTo} onChange={setOpenTo} />
          </div>
        );
      }
    }

    if (flow === 'recent') {
      if (step === 1) {
        return (
          <div className="space-y-5">
            {!knownEmail && (
              <div>
                <label className={labelClass}>Email</label>
                <input name="email" type="email" required onChange={handleChange} value={formData.email || ''} className={inputClass} placeholder="you@example.com" />
              </div>
            )}
            <div>
              <label className={labelClass}>College</label>
              <Autocomplete name="college" onChange={handleChange} value={formData.college || ''} suggestions={COLLEGES} placeholder="e.g. Duke University" />
            </div>
            <div>
              <label className={labelClass}>Major</label>
              <Autocomplete name="targetMajors" onChange={handleChange} value={formData.targetMajors || ''} suggestions={MAJORS} placeholder="e.g. Finance (comma separated)" />
            </div>
          </div>
        );
      } else {
        return (
          <div className="space-y-5">
            <div>
              <label className={labelClass}>Career you want to explore</label>
              <input name="targetCareers" type="text" onChange={handleChange} value={formData.targetCareers || ''} className={inputClass} placeholder="e.g. Consulting (comma separated)" />
            </div>
            <div className="pt-4 border-t border-rule">
              <label className={labelClass}>Social media (optional)</label>
              <select name="contactPlatform" onChange={handleChange} value={formData.contactPlatform || ''} className="input cursor-pointer">
                <option value="">Choose one</option>
                <option value="Instagram">Instagram</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Twitter">Twitter / X</option>
                <option value="Snapchat">Snapchat</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {formData.contactPlatform === 'Other' && (
              <div>
                <label className={labelClass}>Platform name</label>
                <input name="otherContactPlatform" type="text" onChange={handleChange} value={formData.otherContactPlatform || ''} className={inputClass} placeholder="e.g. TikTok" />
              </div>
            )}
            {formData.contactPlatform && (
              <div>
                <label className={labelClass}>Handle or link (optional)</label>
                <input name="contactInfo" type="text" onChange={handleChange} value={formData.contactInfo || ''} className={inputClass} placeholder="e.g. @username" />
              </div>
            )}
          </div>
        );
      }
    }

    // Current students, page two: what they do at Westlake (both required).
    if (flow === 'student' && step === 1) {
      return (
        <div className="space-y-4">
          <p className="text-ink-muted text-sm">
            Use this to find friends and other similar Chaps!
          </p>
          <WestlakeHighlights
            dense
            id="ob-st-wh"
            showHighlight={false}
            value={{ activities, classes }}
            onChange={(v) => { setActivities(v.activities); setClasses(v.classes); }}
          />
        </div>
      );
    }

    // Current students, page three: three quick questions, then straight in.
    // Two columns from tablet width up, so the page fits one screen.
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {!knownEmail && (
          <div>
            <label htmlFor="st-email" className={labelClass}>Email</label>
            <input id="st-email" name="email" type="email" required onChange={handleChange} value={formData.email || ''} className={inputClass} placeholder="you@example.com" />
          </div>
        )}
        <div>
          <label htmlFor="st-colleges" className={labelClass}>Colleges you're looking at</label>
          <Autocomplete id="st-colleges" name="targetColleges" onChange={handleChange} value={formData.targetColleges || ''} suggestions={COLLEGES} placeholder="e.g. UT Austin, Rice" />
        </div>
        <div>
          <label htmlFor="st-majors" className={labelClass}>What you might study</label>
          <Autocomplete id="st-majors" name="targetMajors" onChange={handleChange} value={formData.targetMajors || ''} suggestions={MAJORS} placeholder="e.g. Economics" />
        </div>
        <div>
          <label htmlFor="st-careers" className={labelClass}>Careers you're curious about</label>
          <input id="st-careers" name="targetCareers" type="text" onChange={handleChange} value={formData.targetCareers || ''} className={inputClass} placeholder="e.g. Medicine, software" />
        </div>
        <div>
          <label htmlFor="st-cities" className={labelClass}>Cities you might live in after college</label>
          <input id="st-cities" name="targetCities" type="text" autoComplete="off" onChange={handleChange} value={formData.targetCities || ''} className={inputClass} placeholder="e.g. Austin, Denver, New York" />
        </div>
        <p className="text-sm text-ink-faint sm:col-span-2">All optional. These decide which alumni you see first and who gets your questions.</p>
      </div>
    );
  };

  // The name/class step counts as step 1 of the progress bar, ahead of the
  // flow's own profile steps.
  const flowSteps = (f) => (f === 'post_college' ? 5 : f === 'established' ? 3 : f === 'student' ? 2 : 1);
  const totalSteps = 1 + flowSteps(flow || computeFlow(gradYear) || 'post_college');

  // Grad-year gate: shown when we don't yet know the year (e.g. arriving from
  // Google sign-in). Once entered, it derives the flow and drops into step 1.
  if (!identityConfirmed || !flow) {
    const needsYear = !flow;
    const yearNum = parseInt(gradYear, 10);
    const stillAtWestlake = needsYear && String(gradYear).length === 4 && yearNum > latestGraduatedClass;
    const handleYear = (e) => {
      e.preventDefault();
      if (!firstName.trim() || !(formData.location || '').trim()) return;
      if (!ageBand || ageBand === 'under13' || !agreed) return;
      if (needsYear) {
        const f = computeFlow(gradYear);
        if (!f) return;
        setFlow(f);
      }
      setIdentityConfirmed(true);
      setStep(1);
    };
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-3 sm:p-5">
        <OnboardingBackdrop />
        <div className={cardClass('max-w-5xl')}>
          <OnboardingProgress current={1} total={totalSteps} />
          <h1 className="font-heading text-[1.75rem] leading-tight sm:text-3xl lg:text-4xl font-semibold text-ink tracking-tight mb-3 sm:mb-5">
            {firstName ? `Hi, ${firstName}.` : 'What\'s your name?'}
          </h1>
          <form onSubmit={handleYear}>
            {/* Desktop: details left with Continue under them, Chap picker as
                its own column on the right. Phone: one column, picker after the
                details, then Continue. */}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10 lg:gap-y-6">
              <div className="space-y-4">
              <div className="grid gap-3 grid-cols-2 sm:gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor="ob-first" className={labelClass}>First name</label>
                  <input
                    id="ob-first"
                    type="text"
                    required
                    autoFocus
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="ob-last" className={labelClass}>Last name</label>
                  <input
                    id="ob-last"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="ob-nick" className={labelClass}>
                  Go by something else? <span className="text-ink-faint font-normal">(optional)</span>
                </label>
                <input
                  id="ob-nick"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Kate"
                />
              </div>

              <div className="grid gap-3 grid-cols-2 items-start sm:gap-5">
                {needsYear && (
                  <div className="flex flex-col gap-2">
                    <label htmlFor="ob-year" className={labelClass}>Westlake class of</label>
                    <input
                      id="ob-year"
                      type="number"
                      min="1950"
                      max="2035"
                      required
                      value={gradYear}
                      onChange={(e) => setGradYear(e.target.value)}
                      className={`${inputClass} tabular`}
                      placeholder="e.g. 2019"
                      aria-describedby={stillAtWestlake ? 'ob-year-note' : undefined}
                    />
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <label htmlFor="ob-city" className={labelClass}>City you live in</label>
                  <input
                    id="ob-city"
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={formData.location || ''}
                    onChange={(e) => setFormData(f => ({ ...f, location: e.target.value }))}
                    className={inputClass}
                    placeholder="e.g. Austin, TX"
                  />
                </div>
              </div>
              {stillAtWestlake && (
                <p id="ob-year-note" role="status" className="text-sm text-ink-muted">
                  Still at Westlake? You'll get a quick student setup, then you can ask alumni questions.
                </p>
              )}

              <div className="grid gap-3 grid-cols-2 items-start sm:gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor="ob-age" className={labelClass}>Your age</label>
                  <select
                    id="ob-age"
                    required
                    value={ageBand}
                    onChange={(e) => setAgeBand(e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                    aria-describedby={ageBand === 'under13' ? 'ob-age-note' : undefined}
                  >
                    <option value="" disabled>Choose one</option>
                    <option value="18+">18 or older</option>
                    <option value="13-17">13 to 17</option>
                    <option value="under13">Under 13</option>
                  </select>
                </div>
              </div>
              {ageBand === 'under13' && (
                <p id="ob-age-note" role="alert" className="text-sm font-medium text-action-text">
                  ChapConnect is for people 13 and older, so you can't join yet. Nothing you typed here has been saved.
                </p>
              )}
              <p className="text-sm text-ink-muted">
                Anyone on ChapConnect can see your name, class year, city, schools and work. Your email stays hidden until you message, reply to or connect with someone.
              </p>
              <label className="flex items-start gap-2.5 text-sm text-ink">
                <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer" />
                <span>
                  I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Terms of Service</a> and <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Privacy Policy</a>
                  {ageBand === '13-17' ? ', and my parent or guardian has agreed to them too.' : '.'}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </label>

              </div>

              <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <ChapPicker value={avatar} onChange={setAvatar} layout="compact" />
              </div>

              <div className="flex lg:col-start-1 lg:row-start-2 lg:self-end">
                <button
                  type="submit"
                  disabled={ageBand === 'under13'}
                  className="btn btn-primary btn-lg w-full lg:w-auto lg:min-w-56"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </form>
          <LegalLinks className="mt-3" />
        </div>
      </div>
    );
  }

  const isSelectorStep = false;
  const isLastStep = (flow === 'post_college' && step === 5) || (flow === 'established' && step === 3) || (flow === 'recent' && step === 2) || (flow === 'student' && step === 2);

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-3 sm:p-5">
      <OnboardingBackdrop />
      <div className={cardClass('max-w-2xl')}>
        <OnboardingProgress current={step + 1} total={totalSteps} />

        <h1 key={`${flow}-${step}`} className="tab-in font-heading text-[1.75rem] leading-tight sm:text-3xl font-semibold text-ink tracking-tight mb-3 sm:mb-5">
          {(flow === 'post_college' && ['Your Westlake years', 'Your undergrad', 'Graduate degrees', 'Your work', 'Staying in touch'][step - 1]) || (flow === 'student' && ['Your time at Westlake', 'What are you thinking about?'][step - 1]) || 'Tell us about yourself'}
        </h1>

        <form onSubmit={isLastStep ? handleSubmit : (e) => { e.preventDefault(); handleNext(); }} className="space-y-4 sm:space-y-5">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={`${flow}-${step}`}
              custom={dir}
              variants={{
                enter: (d) => ({ opacity: 0, x: d >= 0 ? 40 : -40 }),
                center: { opacity: 1, x: 0 },
                exit: (d) => ({ opacity: 0, x: d >= 0 ? -40 : 40 })
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition.base}
              className="stagger-in"
            >
              {renderFields()}
            </motion.div>
          </AnimatePresence>

          {!isSelectorStep && (
            <div className="flex items-center justify-between pt-4 border-t border-rule">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="btn btn-secondary"
                >
                  <ArrowRight className="w-5 h-5 rotate-180" />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Saving</span>
                  </>
                ) : (
                  <>
                    <span>{isLastStep ? 'Finish' : 'Next'}</span>
                    {!isLastStep && <ArrowRight className="w-5 h-5" />}
                  </>
                )}
              </button>
            </div>
          )}
        </form>
        <LegalLinks className="mt-3" />
      </div>
    </div>
  );
}

// Progress across the top of the onboarding card: a Chap running along a road
// (ChapRoad), then the logo and theme controls.
function OnboardingProgress({ current, total }) {
  return (
    <div className="mb-4 sm:mb-6 flex items-end gap-4 sm:gap-5">
      <ChapRoad current={current} total={total} className="flex-1" />
      <div className="flex shrink-0 items-center gap-3">
        <ChapLogo className="h-6 w-auto" />
        <ThemeControls />
      </div>
    </div>
  );
}

// The onboarding card: one shape for every step, so only its width changes.
const cardClass = (width) =>
  `tab-in blk relative w-full ${width} border-2 border-ink p-4 sm:p-7 lg:px-9 lg:py-7 shadow-[6px_6px_0_var(--color-westlake-red)]`;

// Hill Country at sundown behind the card, filling the screen. The scene is
// drawn to its bottom edge, so tall screens show more sky and wide ones more
// of the hills to either side.
function OnboardingBackdrop() {
  return (
    <div className="poster pointer-events-none fixed inset-0 -z-10 bg-[#F6E9CC]" aria-hidden="true">
      <PosterArt name="sunset" className="absolute inset-0 w-full h-full" />
    </div>
  );
}
