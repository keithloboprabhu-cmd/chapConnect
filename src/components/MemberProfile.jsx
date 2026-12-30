import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Briefcase, GraduationCap, Link2, MapPin, X } from 'lucide-react';
import Dialog from './ui/Dialog';
import InitialsAvatar from './InitialsAvatar';
import CommonThread from './CommonThread';
import Reach from './Reach';
import ClassBadge from './ClassBadge';
import { firstName } from '../utils/introductions';
import { openToLabels } from '../utils/openTo';

// Everything a Chap has shared. It grows out of the card you opened it from
// (Dialog's "grow") and shrinks back on close. `member` is a
// match ({ candidate, threads, score }) or null. Keep it mounted and drive it
// with `member`: it leaves after the member is cleared, drawing the last
// one meanwhile.
//
// It renders into <body>: the group panels slide with a transform, and a
// fixed overlay inside a transformed parent would be boxed into that panel.
export default function MemberProfile({ member, userId, onClose, onMessage }) {
  const [shown, setShown] = useState(member || null);
  if (member && member !== shown) setShown(member);
  const m = member || shown;
  const titleId = useId();
  return createPortal(
    <Dialog
      open={Boolean(member)}
      onClose={onClose}
      variant="grow"
      z={150}
      labelledBy={titleId}
      overlayClassName="bg-navy-950/60"
      className="w-full max-w-2xl max-h-[min(88dvh,820px)] overflow-y-auto overscroll-contain rounded-xl border border-rule-strong bg-surface"
    >
      {m && <Profile member={m} titleId={titleId} userId={userId} onClose={onClose} onMessage={onMessage} />}
    </Dialog>,
    document.body,
  );
}

// A job title the matcher filled in for an empty profile isn't worth showing.
const realRole = (r) => (r && r !== 'Professional' ? r : '');

function Profile({ member, titleId, userId, onClose, onMessage }) {
  const c = member.candidate;
  const first = firstName(c.name) || 'This Chap';
  const current = c.jobs.find(j => j.current) || null;
  const headline = [realRole(current?.role || c.primaryCareer), current?.company || c.company].filter(Boolean).join(' at ');
  const openTo = openToLabels(c.openTo);
  const undergrad = c.undergrad || (c.schools.length ? c.primarySchool : '');
  const hasEducation = undergrad || c.primaryMajor || c.gradPrograms.length > 0;
  const hasWestlake = c.highlight || c.activities.length > 0 || c.classes.length > 0;
  const hasMore = openTo.length || c.jobs.length || hasEducation || hasWestlake || c.targetCities.length;

  return (
    <div className="flex flex-col">
      <div className="relative border-b border-rule bg-sunken px-6 pt-6 pb-5">
        <button type="button" onClick={onClose} className="btn btn-ghost btn-icon absolute right-3 top-3" aria-label="Close profile">
          <X className="w-5 h-5" />
        </button>
        <div className="flex flex-wrap items-start gap-x-5 gap-y-4 sm:flex-nowrap">
        <InitialsAvatar name={c.name} seed={c.id || c.name} size={64} />
        <div className="min-w-0 flex-1">
        <h2 id={titleId} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-10 font-heading text-2xl leading-tight text-ink">
          <span>{c.name}</span>
          <ClassBadge year={c.gradYear} />
        </h2>
        {(headline || c.isStudent) && (
          <p className="mt-1.5 flex items-start gap-2 text-ink-muted">
            <Briefcase className="mt-1 w-4 h-4 shrink-0 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
            <span>{c.isStudent ? 'Student at Westlake' : headline}</span>
          </p>
        )}
        {c.location && (
          <p className="mt-1 flex items-start gap-2 text-ink-muted">
            <MapPin className="mt-1 w-4 h-4 shrink-0 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
            <span>{c.location}</span>
          </p>
        )}
        {c.linkedin && (
          <p className="mt-1 flex items-start gap-2">
            <Link2 className="mt-1 w-4 h-4 shrink-0 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
            <a href={/^https?:/i.test(c.linkedin) ? c.linkedin : `https://${c.linkedin}`} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4">LinkedIn</a>
          </p>
        )}
        {onMessage && (
          <div className="mt-5"><Reach person={c} userId={userId} onMessage={() => { onMessage(member); onClose(); }} className="btn btn-primary" /></div>
        )}
        </div>
        </div>
      </div>

      {member.threads && (
        <section className="border-b border-rule px-6 py-4" aria-label={`What you and ${first} have in common`}>
          <CommonThread candidate={c} threads={member.threads} points={member.common?.signs} />
        </section>
      )}

      <div className="flex-1 divide-y divide-rule">
        {openTo.length > 0 && (
          <Section title="Happy to hear from Chaps about">
            <Tags items={openTo} />
          </Section>
        )}

        {c.jobs.length > 0 && (
          <Section title="Work">
            <ul className="space-y-3">
              {c.jobs.map((j, i) => (
                <li key={i}>
                  <p className="font-medium text-ink">
                    {realRole(j.role) || j.company}
                    {j.current && c.jobs.length > 1 && <span className="ml-2 text-sm font-normal text-ink-faint">Now</span>}
                  </p>
                  {realRole(j.role) && j.company && <p className="text-ink-muted">{j.company}</p>}
                  {j.location && j.location !== c.location && <p className="text-sm text-ink-faint">{j.location}</p>}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {hasEducation && (
          <Section title="Education">
            <ul className="space-y-3">
              {(undergrad || c.primaryMajor) && (
                <li className="flex items-start gap-2.5">
                  <GraduationCap className="mt-1 w-4 h-4 shrink-0 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <p className="font-medium text-ink">{undergrad || 'College'}</p>
                    {c.primaryMajor && <p className="text-ink-muted">Majored in {c.primaryMajor}</p>}
                  </div>
                </li>
              )}
              {c.gradPrograms.map((g, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <GraduationCap className="mt-1 w-4 h-4 shrink-0 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <p className="font-medium text-ink">{g.school || g.degree}</p>
                    {(g.school && g.degree) || g.year ? (
                      <p className="text-ink-muted">{[g.school && g.degree, g.year].filter(Boolean).join(', ')}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {hasWestlake && (
          <Section title="At Westlake">
            <div className="space-y-4">
              {c.highlight && (
                <blockquote className="border-l-2 border-heritage pl-4 text-ink leading-relaxed">{c.highlight}</blockquote>
              )}
              {c.activities.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-ink-muted">Activities</h4>
                  <Tags items={c.activities} />
                </div>
              )}
              {c.classes.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-ink-muted">Favourite classes</h4>
                  <Tags items={c.classes} />
                </div>
              )}
            </div>
          </Section>
        )}

        {c.isStudent && c.targetCities.length > 0 && (
          <Section title="Might live after college">
            <Tags items={c.targetCities} />
          </Section>
        )}

        {!hasMore && (
          <p className="px-6 py-6 text-ink-muted">{first} hasn't added more to their profile yet.</p>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="px-6 py-5">
      <h3 className="mb-3 font-heading text-lg text-ink">{title}</h3>
      {children}
    </section>
  );
}

function Tags({ items }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((t) => (
        <li key={t} className="border border-rule bg-sunken px-2.5 py-1 text-sm text-ink panel">{t}</li>
      ))}
    </ul>
  );
}
