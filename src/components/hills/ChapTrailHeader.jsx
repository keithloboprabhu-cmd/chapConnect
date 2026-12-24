import { Briefcase } from 'lucide-react';
import InitialsAvatar from '../InitialsAvatar';
import CollegeLogo from '../CollegeLogo';
import PlaceIcon from '../PlaceIcon';
import { Diamond } from './index';
import { trailStops, sharedStops } from './trail';

/**
 * Top of a Chap card: their initials, name and class year, then what they do
 * now, where they went to college (with the college's logo) and where they
 * live (with their state's outline), one fact per line. The cartoon Chap they
 * picked stays on their profile; cards keep to plain initials. When `threads` are
 * given, the college, work and city you share are red with a small diamond.
 * Without threads, or on your own card, nothing is marked. With `onOpen`, the
 * name is a button that opens their full profile.
 */
export default function ChapTrailHeader({ candidate: c, threads, headingLevel = 3, extra, self = false, onOpen }) {
  const compare = Array.isArray(threads) && !self;
  const shared = compare ? sharedStops(threads) : null;
  const stops = trailStops(c, shared);
  const college = stops.find((s) => s.kind === 'College' && s.full !== 'University');
  const H = `h${headingLevel}`;
  // The matcher fills gaps with 'Professional' and 'University'; those say nothing.
  const career = c.primaryCareer === 'Professional' ? '' : c.primaryCareer;
  const role = [career, c.company].filter(Boolean).join(', ');
  const sameCity = !!(shared?.city && c.location && c.location.startsWith(shared.city.replace(/,.*$/, '')));

  const rows = [
    role && { key: 'work', icon: <Briefcase aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.6} />, label: role, same: !!shared?.work, title: 'Work' },
    college && { key: 'college', icon: <CollegeLogo name={college.full} size={22} />, label: college.full, sub: college.sub, same: college.shared, title: 'College' },
    c.location && { key: 'city', icon: <PlaceIcon location={c.location} size={22} className="text-ink-muted" />, label: c.location, same: sameCity, title: 'City' },
  ].filter(Boolean);

  return (
    <>
      <div className="flex items-start gap-3.5 px-5 pt-5">
        <InitialsAvatar name={c.name} seed={c.id || c.name} size={48} />
        <div className="min-w-0 flex-1 pt-0.5">
          <H className="m-0 font-sans text-[17px] font-semibold leading-snug tracking-normal text-ink break-words">
            {onOpen
              ? <button type="button" onClick={onOpen} aria-haspopup="dialog" className="cursor-pointer text-left underline-offset-4 hover:underline break-words">{c.name}</button>
              : c.name}
          </H>
          {c.gradYear && <p className="m-0 mt-0.5 text-sm text-ink-muted">Westlake, Class of <span className="tabular">{c.gradYear}</span></p>}
          {extra}
        </div>
      </div>

      {rows.length > 0 && (
        <dl className="m-0 mx-5 mt-4 space-y-2 border-t border-rule pt-4">
          {rows.map((r) => (
            <div key={r.key} className="flex items-start gap-3">
              <dt className="grid h-[22px] w-[22px] shrink-0 place-items-center"><span className="sr-only">{r.title}</span>{r.icon}</dt>
              <dd className="m-0 min-w-0 pt-px text-[14.5px] leading-snug">
                <span className={`${r.same ? 'font-semibold text-action-text' : 'text-ink'} break-words`}>{r.label}</span>
                {r.same && (
                  <>
                    <Diamond className="ml-1.5 -mt-0.5 inline-block h-2.5 w-2.5 align-middle" />
                    <span className="sr-only"> (shared with you)</span>
                  </>
                )}
                {r.sub && <span className="text-ink-muted"> · {r.sub}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
