import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { buildGroups, groupMembers, suggestGroups } from '../../utils/affinityGroups';
import { extractAlumProfile } from '../../utils/alumniMatchingEngine';
import { initAskChap, questionsAskedBy } from '../../utils/askChapStore';
import { pickIntroductions } from '../../utils/introductions';
import { initMessageRelay, writtenTo } from '../../utils/messageRelayStore';
import { isStudentProfile } from '../../utils/studentPrivacy';
import { toList } from '../../utils/westlakeHighlights';
import BridgeScene from './BridgeScene';
import GroupSuggestions from './GroupSuggestions';
import Introductions from './Introductions';
import './home.css';

const LINKS = [
  { name: 'Westlake Alumni Association', logo: '/logos/westlake-alumni-association.png', href: 'https://eaneseducationfoundation.org/alumni/', line: 'Reunions, class news and the alumni registry.' },
  { name: 'Eanes ISD', logo: '/logos/eanes-isd.png', href: 'https://www.eanesisd.net/', line: 'District news, calendars and athletics.' },
  { name: 'Eanes Education Foundation', logo: '/logos/eanes-education-foundation.png', href: 'https://eaneseducationfoundation.org/donate/', line: 'Donations fund Eanes teachers and classrooms.' },
];

/** The scene with nobody across the bridge: loading, or nobody to introduce. */
function Still({ me, title, children, busy = false, active }) {
  return (
    <>
      <BridgeScene me={me} active={active} bare={busy} />
      <section className="in still" aria-busy={busy || undefined}>
        <h1>{title}</h1>
        {children}
      </section>
    </>
  );
}

function CopyLink() {
  const [said, setSaid] = useState('');
  const link = window.location.origin;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setSaid('Link copied.'); } catch { setSaid(`Copy this link: ${link}`); }
  };
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={copy}>Copy a link to share</button>
      <span role="status">{said}</span>
    </>
  );
}

/**
 * Home. One introduction, then a few groups, then you're done: most people
 * only come here once, right after signing up, so it has to be worth it that
 * time and leave nothing to keep up with. Stays mounted while other tabs are
 * open, so a half-written message is still here when you come back.
 */
export default function HomeView({ session, profile, matches, loaded, failed, onRetry, active, groups, news, onToggleGroup, onOpenGroup, onTab, onSent }) {
  const navigate = useNavigate();
  const userId = session?.user?.id;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Who you've already written to, so nobody is introduced twice.
    Promise.allSettled([initMessageRelay(), initAskChap()]).then(() => setReady(true));
  }, []);

  const ask = isStudentProfile(profile);
  const student = profile?.flow_type === 'student';
  const me = useMemo(() => profile && ({
    ...extractAlumProfile(profile),
    targetColleges: toList(profile.target_colleges),
    targetMajors: toList(profile.target_majors),
    targetCareers: toList(profile.target_careers),
  }), [profile]);

  // Chosen once per visit (and again if you edit your profile), so sending a
  // message or joining a group doesn't reshuffle what you're looking at.
  const list = useMemo(() => {
    if (!me || !loaded || !ready) return [];
    const written = writtenTo(userId);
    if (ask) questionsAskedBy(profile.user_id).forEach((q) => (q.routedTo || []).forEach((id) => written.add(String(id))));
    return pickIntroductions({ me, people: matches.map((m) => m.candidate), written, ask, student });
  }, [me, matches, loaded, ready, userId, ask, student, profile]);
  const fits = useMemo(() => {
    if (!me || !loaded || ask) return []; // posts carry your name, so groups are for adult alumni
    const all = buildGroups(matches.map((m) => m.candidate)).map((g) => ({ ...g, members: groupMembers(g, matches) }));
    return suggestGroups(all, me, groups);
    // Joining one keeps it on the list, marked as joined.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, matches, loaded, ask]);

  // Someone who signed up as a student isn't in Find until they save an alum profile.
  const listed = profile?.post_grad_school === 'ALUMNI_METADATA';
  const inFind = listed ? 'You’re in Find, so Chaps who join later can look you up.' : 'To be listed in Find, open You and save your profile.';
  const mark = me && { id: me.id, name: me.name, year: me.gradYear };
  const members = matches.filter((m) => m.candidate.isRegisteredUser !== false).length;
  const browse = matches.length > 0 && (
    <button type="button" className="quiet" onClick={() => onTab('matches')}>
      {matches.length === 1 ? 'See who’s in Find' : `Look through ${matches.length.toLocaleString()} Westlake grads`}
    </button>
  );

  let top;
  if (!profile) {
    top = (
      <Still active={active} title="Finish signing up to be introduced.">
        <p>It takes a few minutes: your class year, what you did at Westlake and where you are now.</p>
        <div className="go"><button type="button" className="btn btn-primary" onClick={() => navigate('/')}>Finish signing up</button>{browse}</div>
      </Still>
    );
  } else if (!loaded || !ready) {
    top = <Still me={mark} active={active} busy title="Finding someone you have something in common with"><p>This takes a moment.</p></Still>;
  } else if (list.length) {
    top = (
      <Introductions
        key={JSON.stringify([me, ask])}
        me={me} list={list} ask={ask} isStudent={student} profile={profile} userId={userId}
        active={active} listed={listed} onSent={onSent} onOpenAsk={() => onTab('ask')}
      />
    );
  } else if (failed) {
    top = (
      <Still me={mark} active={active} title="We couldn’t load other Chaps.">
        <p>Check your connection and try again.</p>
        <div className="go"><button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button></div>
      </Still>
    );
  } else if (ask) {
    top = (
      <Still me={mark} active={active} title="Ask alumni anything on the Ask page.">
        <p>{members ? 'There’s nobody new to introduce right now, but any alum here can answer a question there.' : 'No other alumni have joined yet. A question on the Ask page will be there when they do.'}</p>
        <div className="go"><button type="button" className="btn btn-primary" onClick={() => onTab('ask')}>Open the Ask page</button></div>
      </Still>
    );
  } else if (members) {
    top = (
      <Still me={mark} active={active} title="You’ve written to everyone here.">
        <p>There’s nobody left to introduce. {inFind}</p>
        <div className="go">{browse}</div>
      </Still>
    );
  } else {
    top = (
      <Still me={mark} active={active} title="You’re one of the first here.">
        <p>No one else has an account yet, so there’s nobody to introduce. {inFind}</p>
        <div className="go"><CopyLink />{browse}</div>
      </Still>
    );
  }

  return (
    <main className="home">
      {top}
      <div className="after">
        {fits.length > 0 && <GroupSuggestions list={fits} joined={groups} onToggleJoin={onToggleGroup} onOpenGroup={onOpenGroup} onBrowse={() => onTab('groups')} />}
        {news.length > 0 && (
          <section aria-labelledby="home-news">
            <h2 id="home-news">Alumni news</h2>
            <ul className="rows">
              {news.slice(0, 2).map((post) => (
                <li key={post.id}>
                  <button type="button" onClick={() => onTab('board')}>
                    <span><b>{post.title}</b><small>{[post.category, post.date].filter(Boolean).join(', ')}</small></span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="home-links">
          <h2 id="home-links">Eanes ISD and the Alumni Association</h2>
          <ul className="rows three">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noreferrer">
                  <img src={l.logo} alt="" width="40" height="40" loading="lazy" />
                  <span><b>{l.name}</b><small>{l.line}</small></span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
