import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ExternalLink, GraduationCap, Lock, MapPin } from 'lucide-react';
import ChapAvatar from './ChapAvatar';

// The matcher explains itself in its own terms ("Field alignment: ... (24% of
// the match)"). Here its lines become plain sentences, and the caveats about
// how much of a profile it could read are kept apart from the reasons. The
// matcher already lists the strongest reason first, so the order still shows
// strength without the percentages. A line it doesn't recognise (the AI
// pass writes its own) is shown as it is.
const PLAIN = {
  'Computer Science': 'computer science',
  Engineering: 'engineering',
  'Math / Physical Sciences': 'math and the physical sciences',
  'Biological Sciences': 'biology',
  'Health / Pre-Med': 'medicine',
  'Finance / Business': 'business and finance',
  'Economics / Policy': 'economics and policy',
  'Pre-Law / Government': 'law and government',
  'Humanities / Communications': 'the humanities',
  'Arts / Design': 'art and design',
  'Quant / Tech': 'numbers and technology',
  'Civic / Leadership': 'leadership and public service',
  'Life Science / Medicine': 'science and medicine',
  'Creative Arts': 'the arts',
  'Corporate / Finance': 'business',
  'Apex Athletic': 'competitive sport',
  'STEM Advanced': 'advanced STEM',
  'Humanities / Writing': 'humanities and writing',
  'Business / Economics': 'business and economics',
  'Creative / Fine Arts': 'the fine arts',
  'Texas Powerhouse': 'a big Texas university',
  'Elite Private / Ivy': 'a selective private university',
  'Out-of-State Public': 'an out-of-state public university',
  'In-State Regional': 'a Texas regional university',
};
const plain = (names) => {
  const parts = names.split(' and ').map((n) => PLAIN[n.trim()] || n.trim());
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
};
const EARLY = 'This is an early match. Your profile is missing some of what the matcher reads, so add your clubs, favourite classes and target colleges for a closer one.';
const RULES = [
  [/^Field alignment: .+? both sit in (.+?) \(\d+% of the match\)\.$/, (m) => `Same field as you: ${plain(m[1])}.`],
  [/^Shared archetype: (.+?) — the same behavioural profile/, (m, f) => `Your clubs and ${f}'s career lean the same way, toward ${plain(m[1])}.`],
  [/^Same college: they actually attended (.+?), one of your targets/, (m, f) => `${f} went to ${/^University\b/.test(m[1]) ? 'the ' : ''}${m[1]}, one of the colleges on your list.`],
  [/^College tier: your targets and their path both land in (.+?) \(\d+%\)\.$/, (m, f) => `${f} went to ${plain(m[1])}, like the ones on your list.`],
  [/^Class zone: a shared (.+?) academic lean/, (m) => `You lean toward the same kind of classes: ${plain(m[1])}.`],
  [/^Nearest available profile: .+? (?:works in|came out of) (.+?), the closest fit/, (m, f) => `No close overlap yet. ${f} (${m[1]}) is the nearest fit to what you've shared so far.`],
  [/^Provisional match: your profile covers/, () => EARLY, 'edit'],
  [/^Provisional match: this alum's record/, (m, f) => `${f}'s profile is short, so this match rests on limited information.`, 'note'],
  [/^Assessed on \d+% of the matching model/, () => 'Matched on part of your profiles. More detail on either side would sharpen it.', 'edit'],
  [/^Nearest available profile: nothing you have declared/, () => "Nothing you've added overlaps another Chap's profile yet. Add your intended majors and favourite classes for a closer match.", 'edit'],
];
function readThreads(threads, first) {
  const reasons = [];
  const notes = [];
  let edit = false;
  for (const line of threads || []) {
    const rule = RULES.find(([re]) => re.test(line));
    if (!rule) { reasons.push(line); continue; }
    const text = rule[1](line.match(rule[0]), first);
    if (rule[2]) { notes.push(text); edit = edit || rule[2] === 'edit'; } else reasons.push(text);
  }
  return { reasons, notes, edit };
}

export default function MatchCard({ matchData }) {
  if (!matchData || !matchData.mentor) return null;
  const { mentor, commonThreads, isAIPowered, holisticAssessment } = matchData;
  const gradYear = mentor.grad_year || mentor.gradYear;
  const first = (mentor.name || '').split(' ')[0] || 'This Chap';
  const { reasons, notes, edit } = readThreads(commonThreads, first);

  const rows = [
    {
      Icon: Briefcase,
      content:
        mentor.current_position ||
        mentor.currentPosition ||
        [mentor.career, mentor.company].filter(Boolean).join(' · '),
    },
    (mentor.college || mentor.undergraduate_education) && {
      Icon: GraduationCap,
      content: mentor.college || mentor.undergraduate_education,
      sub: [mentor.first_grad_education, mentor.second_grad_education].filter(Boolean),
    },
    mentor.location && { Icon: MapPin, content: mentor.location },
  ].filter(Boolean);

  return (
    <article className="bg-surface border border-rule panel">
      <header className="flex items-start gap-5 border-b border-rule p-6">
        <ChapAvatar avatar={mentor.chapAvatar} seed={mentor.id || mentor.name} size={64} />
        <div className="min-w-0">
          <p className="text-sm text-ink-faint">Your match</p>
          <h2 className="font-heading text-2xl font-semibold text-ink leading-tight tracking-tight">
            {mentor.name}
          </h2>
          {gradYear && (
            <p className="mt-1 text-sm text-ink-muted">
              Class of <span className="tabular text-heritage font-medium">{gradYear}</span>
            </p>
          )}
        </div>
      </header>

      <dl className="p-6 space-y-4">
        {rows.map(({ Icon, content, sub }, i) => (
          <div key={i} className="flex items-start gap-3">
            <dt className="flex-shrink-0 mt-0.5">
              <Icon className="w-4 h-4 text-ink-faint" aria-hidden="true" />
            </dt>
            <dd className="min-w-0 text-ink">
              {content}
              {sub?.map((line) => (
                <span key={line} className="block text-sm text-ink-muted">
                  {line}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-rule px-6 py-6">
        <h3 className="font-heading text-sm font-semibold text-ink">Why you match</h3>

        {isAIPowered && holisticAssessment && (
          <p className="mt-3 border-l-2 border-heritage pl-4 text-ink-muted leading-relaxed">
            {holisticAssessment}
          </p>
        )}

        {reasons.length > 0 && (
          <ul className="mt-4 space-y-0">
            {reasons.map((reason, i) => (
              <li
                key={i}
                className="border-t border-rule py-3 text-ink leading-snug first:border-t-0 first:pt-0"
              >
                {reason}
              </li>
            ))}
          </ul>
        )}

        {notes.length > 0 && (
          <div className="mt-4 bg-sunken px-4 py-3 text-sm leading-relaxed text-ink-muted panel">
            {notes.map((note) => <p key={note}>{note}</p>)}
            {edit && (
              <Link to="/dashboard?tab=profile" className="mt-1 inline-block font-medium text-action-text underline underline-offset-2 hover:text-action-hover">
                Edit your profile
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-rule p-6 flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <Lock className="w-4 h-4 shrink-0 text-ink-faint" aria-hidden="true" />
          Email stays hidden until {first} replies.
        </p>

        <a
          href={`https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(
            `${mentor.name} ${mentor.college || ''} ${mentor.current_position || ''}`
          )}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink border-b border-rule-strong hover:border-ink pb-0.5 transition-colors cursor-pointer"
        >
          Find on LinkedIn
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
