import { Briefcase } from 'lucide-react';
import CollegeLogo from '../CollegeLogo';
import InitialsAvatar from '../InitialsAvatar';
import PlaceIcon from '../PlaceIcon';
import Reach from '../Reach';
import { schoolName } from '../../utils/introductions';
import { isBlank, tagKey } from '../../utils/westlakeHighlights';

const real = (s) => (isBlank(s) || s === 'Professional' || s === 'University' ? '' : String(s).trim());
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '');

// The line only they could have written. Without one, what they did at
// Westlake; the part you share is already on the card.
function ownWords(c, common) {
  if (real(c.highlight)) return { quote: c.highlight.trim().replace(/^["“”']+|["“”']+$/g, '') };
  const rest = (c.activities || []).filter((x) => real(x) && !common.signs.some((s) => tagKey(s) === tagKey(x))).slice(0, 3);
  return rest.length ? { did: and(rest) } : {};
}

/**
 * One person in Find: who they are, what they do now, the one most telling
 * thing you share, and a line of their own. Everything else is in the profile
 * their name opens, which grows out of this card (lib/grow.js looks for
 * `chap-card`).
 */
export default function ChapCard({ person: c, common, headingLevel = 2, userId, onOpen, onMessage, onAsk, onTestReply }) {
  const H = `h${headingLevel}`;
  const work = [real(c.primaryCareer), real(c.company)].filter((s, i, all) => s && all.indexOf(s) === i).join(', ');
  const place = isBlank(String(c.location || '').split(',')[0]) ? '' : c.location;
  const school = real(c.primarySchool);
  const own = ownWords(c, common);

  return (
    <>
      <div className="flex items-start gap-3.5">
        <InitialsAvatar name={c.name} seed={c.id || c.name} size={44} />
        <div className="min-w-0 flex-1">
          <H className="m-0 font-sans text-[1.0625rem] font-semibold leading-snug tracking-normal text-ink">
            <button type="button" onClick={onOpen} aria-haspopup="dialog" className="find-name">{c.name}</button>
          </H>
          {c.gradYear && <p className="m-0 text-sm text-ink-muted">Class of <span className="tabular">{c.gradYear}</span></p>}
        </div>
      </div>

      {(work || place || school) && (
        <ul className="find-facts">
          {work && <li><Briefcase aria-hidden="true" strokeWidth={1.6} /><span className="text-ink">{work}</span></li>}
          {school && <li><CollegeLogo name={school} size={20} /><span>{schoolName(school)}</span></li>}
          {place && <li><PlaceIcon location={place} size={20} /><span>{place}</span></li>}
        </ul>
      )}

      {common.line && <p className="find-share">{common.line}</p>}
      {own.quote && <p className="find-own">“{own.quote}”</p>}
      {own.did && <p className="find-own"><span className="text-ink">At Westlake:</span> {own.did}</p>}

      <div className="find-foot">
        {onAsk ? <button type="button" onClick={onAsk} className="btn btn-secondary btn-sm">Ask a question</button>
          : <Reach person={c} userId={userId} onMessage={onMessage} onTestReply={onTestReply} />}
      </div>
    </>
  );
}
