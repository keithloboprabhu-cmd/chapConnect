import Reach from './Reach';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { fadeOnly, fadeUp, slide } from '../lib/motion';
import { Sticker } from './hills';
import { Pennant } from './hills/motifs';
import { INDUSTRIES } from '../utils/smartSearch';
import { ArrowLeft, Check, MessageSquare, Plus, Search, Trash2, Users } from 'lucide-react';
import ClassBadge from './ClassBadge';
import ChapEmpty from './ChapEmpty';
import MemberProfile from './MemberProfile';
import DiamondBurst from './motion/DiamondBurst';
import SegmentedControl from './ui/SegmentedControl';
import { ENOUGH, GROUP_TYPES, TYPE_LABEL, buildGroups, groupMembers, groupsThatFit } from '../utils/affinityGroups';
import { extractAlumProfile } from '../utils/alumniMatchingEngine';
import { groupIcon, groupShapePath } from '../utils/groupIcons';
import InitialsAvatar from './InitialsAvatar';
import { ShapeIcon } from './PlaceIcon';
import CollegeLogo from './CollegeLogo';
import { addGroupPost, deleteGroupPost, groupPosts, initGroupPosts, postCounts } from '../utils/groupPostsStore';

// Groups are mostly a way to find Chaps who share something: a city, a
// college, a line of work, a Westlake team or a decade. Browse or search
// them, open one to see who is in it, join the ones that fit, and post to a
// group's board. Opening a group slides forward; "All groups" slides back.
export default function GroupsView({ matches, joined = [], startWith = null, onToggleJoin, onMessage, canJoin = true, profile, userId, loading }) {
  // `startWith` opens a group straight away, when you came from its card on Home.
  const [openId, setOpenId] = useState(startWith);
  const [lastOpen, setLastOpen] = useState(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('members');
  // Bumped when posts load or change, so counts and boards re-read the store.
  const [, setPostsVersion] = useState(0);
  const refreshPosts = () => setPostsVersion(v => v + 1);
  useEffect(() => { initGroupPosts().then(refreshPosts); }, []);

  const self = useMemo(() => (profile ? extractAlumProfile(profile) : null), [profile]);
  const all = useMemo(() => (
    buildGroups(matches.map(m => m.candidate)).map(g => ({ ...g, members: groupMembers(g, matches) }))
  ), [matches]);
  // A group is listed once enough people are in it, or if you joined it.
  const groups = useMemo(() => all.filter(g => g.members.length >= ENOUGH || joined.includes(g.id)), [all, joined]);
  const fits = useMemo(() => (canJoin && self ? groupsThatFit(groups, self, joined) : []), [groups, joined, self, canJoin]);
  const counts = postCounts();

  const open = all.find(g => g.id === openId);
  const dir = open ? 1 : -1;
  // Under reduced motion the panels cross-fade in place instead of sliding.
  const variants = useReducedMotion() ? fadeOnly : slide;
  const author = { id: profile?.user_id, name: profile?.name, gradYear: profile?.grad_year, avatar: self?.avatar };
  const openGroup = (id) => { setOpenId(id); setLastOpen(id); };

  return (
    <div className="tab-in">
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        {open ? (
          <GroupDetail
            key={`group-${open.id}`}
            dir={dir}
            variants={variants}
            open={open}
            isIn={joined.includes(open.id)}
            canJoin={canJoin}
            author={author}
            posts={groupPosts(open.id)}
            onPostsChange={refreshPosts}
            onBack={() => setOpenId(null)}
            onToggleJoin={onToggleJoin}
            userId={userId}
            onMessage={onMessage}
          />
        ) : (
          <GroupList
            key="groups"
            dir={dir}
            variants={variants}
            groups={groups}
            loading={loading}
            fits={fits}
            joined={joined}
            counts={counts}
            returnTo={lastOpen}
            filters={{ query, setQuery, type, setType, sort, setSort }}
            onOpen={openGroup}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- The list ----------------------------------------------------------------

const byMembers = (a, b) => b.members.length - a.members.length || a.name.localeCompare(b.name);
const byName = (a, b) => a.name.localeCompare(b.name);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const PREVIEW = 6;

// A college found in the data says something its name doesn't: the class
// years and the most common field.
function collegeFacts(members) {
  const years = members.map(m => parseInt(m.candidate.gradYear, 10)).filter(Boolean).sort((a, b) => a - b);
  const fields = new Map();
  members.forEach(m => { const f = m.candidate.industry; if (f) fields.set(f, (fields.get(f) || 0) + 1); });
  const [field, n] = [...fields.entries()].sort((a, b) => b[1] - a[1])[0] || [];
  const span = years.length === 0 ? '' : years[0] === years[years.length - 1] ? `Class of ${years[0]}.` : `Classes of ${years[0]} to ${years[years.length - 1]}.`;
  const label = field ? String(INDUSTRIES[field] || field).toLowerCase() : '';
  const work = field && n > 1 ? (n === members.length ? ` All work in ${label}.` : ` Most common field: ${label}.`) : '';
  return (span + work).trim();
}

function GroupList({ dir, variants, groups, fits, joined, counts, returnTo, filters, loading, onOpen }) {
  const { query, setQuery, type, setType, sort, setSort } = filters;
  const listRef = useRef(null);
  const barRef = useRef(null);
  const reduce = useReducedMotion();

  // Coming back from a group puts focus back on its card.
  useEffect(() => {
    if (!returnTo) return;
    listRef.current?.querySelector(`[data-group="${CSS.escape(returnTo)}"]`)?.focus();
  }, [returnTo]);

  const order = sort === 'az' ? byName : byMembers;
  const yours = groups.filter(g => joined.includes(g.id)).sort(order);
  const byType = Object.fromEntries(GROUP_TYPES.map(t => [t.id, groups.filter(g => g.type === t.id).sort(order)]));
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matchesQuery = (g) => words.every(w => `${g.name} ${g.blurb} ${TYPE_LABEL[g.type]}`.toLowerCase().includes(w));
  const flat = words.length > 0 || type !== 'all';
  const pool = type === 'all' ? groups.slice().sort(order) : type === 'yours' ? yours : byType[type] || [];
  const results = flat ? pool.filter(matchesQuery) : [];

  const showType = (id) => {
    setType(id);
    barRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  const clear = () => { setQuery(''); setType('all'); };

  // The full view: your groups, the ones that fit you, then a few of each
  // kind with a way to see the rest. Nothing shows twice.
  const shown = new Set([...yours, ...fits].map(g => g.id));
  const sections = flat ? [] : [
    yours.length > 0 && { key: 'yours', title: 'Your groups', tone: 'red', items: yours },
    fits.length > 0 && { key: 'fits', title: 'Groups that fit you', tone: 'gold', items: fits, note: 'From your city, college, work, Westlake activities and class year.' },
    ...GROUP_TYPES.map(t => {
      const items = byType[t.id].filter(g => !shown.has(g.id));
      if (items.length === 0) return null;
      return { key: t.id, title: t.label, tone: t.tone, total: byType[t.id].length, items: items.slice(0, PREVIEW), more: items.length > PREVIEW ? () => showType(t.id) : null, many: t.many };
    }),
  ].filter(Boolean);

  // Only while filtering; the full view's count is already in "Show".
  const summary = flat ? `${plural(results.length, 'group', 'groups')}${words.length ? ` matching “${query.trim()}”` : ''}` : '';

  return (
    <motion.div ref={listRef} custom={dir} variants={variants} initial="hidden" animate="show" exit="exit" className="space-y-8">
      <div>
        <Sticker tone="flat" className="block text-[15px]">By city, college, work and more</Sticker>
        <h2 className="font-heading text-4xl text-ink">Groups</h2>
        <p className="mt-1 max-w-2xl text-ink-muted">Each group is the Chaps who share a city, a college, a line of work, a Westlake team or a decade. Open one to see who is in it, message someone or post to the group.</p>
      </div>

      {/* Nothing to search until there are more groups than fit on a screen. */}
      {(groups.length > 6 || flat) && (
      <div ref={barRef} className="scroll-mt-24 space-y-3">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <label htmlFor="group-search" className="label">Find a group</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
              <input id="group-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="A city, college, sport or field" autoComplete="off" className="input pl-11" />
            </div>
          </div>
          <div>
            <label htmlFor="group-sort" className="label">Sort by</label>
            <select id="group-sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input cursor-pointer sm:w-auto">
              <option value="members">Most members</option>
              <option value="az">Name, A to Z</option>
            </select>
          </div>
        </div>
        {/* Kinds of group as chips you can see at a glance, instead of a
            hidden dropdown. Each carries its count. */}
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All groups', n: groups.length },
            ...(yours.length > 0 ? [{ id: 'yours', label: 'Your groups', n: yours.length }] : []),
            ...GROUP_TYPES.map(t => ({ id: t.id, label: t.label, n: byType[t.id].length })).filter(t => t.n > 0),
          ].map(c => (
            <button
              key={c.id}
              type="button"
              aria-pressed={type === c.id}
              onClick={() => setType(c.id)}
              className="group-chip"
            >
              <span>{c.label}</span>
              <span className="group-chip-n tabular">{c.n}</span>
            </button>
          ))}
        </div>
        <div className={`flex flex-wrap items-center gap-3 ${flat ? 'min-h-9' : ''}`}>
          <p className="text-sm text-ink-muted" aria-live="polite">{summary}</p>
          {flat && <button type="button" onClick={clear} className="btn btn-ghost btn-sm">Show all groups</button>}
        </div>
      </div>
      )}

      {!flat && groups.length === 0 && (loading ? (
        <p role="status" className="text-ink-muted">Loading groups…</p>
      ) : (
        <div className="max-w-xl">
          <h3 className="font-heading text-2xl text-ink">No groups yet.</h3>
          <p className="mt-2 text-ink-muted">A group shows up here once {ENOUGH} other Chaps share something, like a college or a team. You don’t have to set anything up.</p>
        </div>
      ))}

      {flat ? (
        results.length === 0 ? (
          <div className="blk cut p-6 text-center">
            <p className="font-semibold text-ink">{type === 'yours' && words.length === 0 ? 'You haven’t joined a group yet.' : 'No groups match that.'}</p>
            <p className="mt-1 text-sm text-ink-muted">Try a city, a college, a sport or a line of work.</p>
          </div>
        ) : (
          <GroupGrid items={results} joined={joined} counts={counts} showType={type === 'all' || type === 'yours'} onOpen={onOpen} />
        )
      ) : sections.map(sec => (
        <section key={sec.key} aria-labelledby={`groups-${sec.key}`} className="space-y-4">
          <div>
            <h3 id={`groups-${sec.key}`} className="flex items-center gap-3 font-heading text-2xl text-ink">
              <Pennant tone={sec.tone} />
              <span>{sec.title}</span>
              <span className="tabular text-base font-sans font-medium text-ink-muted">{sec.total ?? sec.items.length}</span>
            </h3>
            {sec.note && <p className="mt-1 text-sm text-ink-muted">{sec.note}</p>}
          </div>
          <GroupGrid items={sec.items} joined={joined} counts={counts} showType={sec.key === 'yours' || sec.key === 'fits'} onOpen={onOpen} />
          {sec.more && (
            <button type="button" onClick={sec.more} className="btn btn-secondary btn-sm">See all {sec.total} {sec.many}</button>
          )}
        </section>
      ))}
    </motion.div>
  );
}

// The group's icon on a small tile. A single college shows its own logo as
// the tile; a city shows its state's outline and a region a map of its states.
export function GroupIcon({ group, size = 'md' }) {
  const px = size === 'lg' ? 48 : 40;
  if (group.type === 'college' && group.kind === 'found') return <CollegeLogo name={group.name} size={px} className="rounded-md" />;
  const shape = groupShapePath(group);
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-md border border-rule bg-sunken text-ink-muted" style={{ width: px, height: px }}>
      {shape
        ? <ShapeIcon d={shape} size={Math.round(px * 0.7)} strokeWidth={1.2} />
        : createElement(groupIcon(group), { className: size === 'lg' ? 'h-6 w-6' : 'h-5 w-5', strokeWidth: 1.6 })}
    </span>
  );
}

function GroupGrid({ items, joined, counts, showType, onOpen }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(g => {
        const isIn = joined.includes(g.id);
        const posts = counts[g.id] || 0;
        const facts = g.kind === 'found' && g.type === 'college' ? collegeFacts(g.members) : '';
        return (
          <li key={g.id}>
            <button type="button" data-group={g.id} onClick={() => onOpen(g.id)} className="card-pro flex h-full w-full flex-col items-start gap-2 p-5 text-left cursor-pointer">
              <span className="flex w-full items-start gap-3">
                <GroupIcon group={g} />
                <span className="min-w-0 flex-1">
                  {showType && <span className="block text-[13px] font-semibold text-ink-muted">{TYPE_LABEL[g.type]}</span>}
                  <span className="block font-semibold text-ink">{g.name}</span>
                </span>
                {isIn && <span className="shrink-0 text-xs font-medium text-action-text">Joined</span>}
              </span>
              <span className="text-sm text-ink-muted">{facts || g.blurb}</span>
              <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5">
                {g.members.length > 0 && (
                  <span className="flex -space-x-1" aria-hidden="true">
                    {g.members.slice(0, 4).map((m, i) => (
                      <InitialsAvatar key={m.candidate.id || i} name={m.candidate.name} seed={m.candidate.id || m.candidate.name} size={26} className="ring-2 ring-[var(--surface)] text-[10px]!" />
                    ))}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                  <Users className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  {g.members.length === 0 ? 'No one else yet' : plural(g.members.length, 'Chap', 'Chaps')}
                </span>
                {posts > 0 && (
                  <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                    <MessageSquare className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    {plural(posts, 'post', 'posts')}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ---- One group -----------------------------------------------------------------

function GroupDetail({ dir, variants, open, isIn, canJoin, author, posts, onPostsChange, onBack, onToggleJoin, userId, onMessage }) {
  const [tab, setTab] = useState('members');
  // Joining is a new shared thread, so it gets a burst of diamonds. Leaving doesn't.
  const [burst, setBurst] = useState(0);
  const headingRef = useRef(null);
  useEffect(() => { headingRef.current?.focus(); }, []);
  const toggle = () => {
    if (!isIn) setBurst((b) => b + 1);
    onToggleJoin(open.id);
  };
  return (
    <motion.div custom={dir} variants={variants} initial="hidden" animate="show" exit="exit" className="space-y-6">
      <button type="button" onClick={onBack} className="btn btn-ghost btn-sm -ml-2">
        <ArrowLeft className="w-4 h-4" /> <span>All groups</span>
      </button>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <h2 ref={headingRef} tabIndex={-1} className="flex items-center gap-3 font-heading text-3xl text-ink outline-none"><GroupIcon group={open} size="lg" /><span>{open.name}</span></h2>
          <p className="mt-1 text-ink-muted">{open.blurb}</p>
        </div>
        {canJoin && (
          <button type="button" onClick={toggle} className={`relative btn ${isIn ? 'btn-secondary' : 'btn-primary'}`}>
            {isIn ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isIn ? 'Joined' : 'Join group'}</span>
            {burst > 0 && <DiamondBurst key={burst} rx={84} ry={38} />}
          </button>
        )}
      </div>
      <SegmentedControl
        label={`${open.name}: members or posts`}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'members', label: `Members (${open.members.length})` },
          { value: 'posts', label: `Posts (${posts.length})` },
        ]}
        className="w-fit"
      />
      <div role="tabpanel" aria-label={tab === 'members' ? 'Members' : 'Posts'}>
        {tab === 'members'
          ? <MemberList members={open.members} userId={userId} onMessage={onMessage} />
          : <GroupBoard group={open} posts={posts} canPost={canJoin && isIn && !!author.id} canJoin={canJoin} author={author} onChange={onPostsChange} />}
      </div>
    </motion.div>
  );
}

const memberText = (c) => [c.name, c.primaryCareer, c.company, c.location, c.primarySchool, c.gradYear].filter(Boolean).join(' ').toLowerCase();

function MemberList({ members, userId, onMessage }) {
  const [q, setQ] = useState('');
  // The member whose full profile is open in the drawer.
  const [viewing, setViewing] = useState(null);
  const needle = q.trim().toLowerCase();
  const shown = needle ? members.filter(m => memberText(m.candidate).includes(needle)) : members;
  if (members.length === 0) {
    return <ChapEmpty avatar="blue:scholar" title="Just you so far">Chaps who fit this group will show up here as they join ChapConnect.</ChapEmpty>;
  }
  return (
    <div className="space-y-4">
      {members.length > PREVIEW && (
        <div className="max-w-md">
          <label htmlFor="member-search" className="label">Search members</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-ink-faint" strokeWidth={1.75} aria-hidden="true" />
            <input id="member-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, job, company or city" autoComplete="off" className="input pl-11" />
          </div>
        </div>
      )}
      {shown.length === 0 ? (
        <p className="text-ink-muted" aria-live="polite">No members match “{q.trim()}”.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((m, i) => {
            const c = m.candidate;
            const work = [c.primaryCareer !== 'Professional' && c.primaryCareer, c.company].filter(Boolean).join(' at ') || c.primarySchool;
            return (
              <li key={c.id || i} data-chap-card className="card-pro flex items-center gap-3 p-3">
                <button
                  type="button"
                  onClick={() => setViewing(m)}
                  aria-haspopup="dialog"
                  className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  <InitialsAvatar name={c.name} seed={c.id || c.name} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold text-ink"><span className="truncate underline-offset-4 decoration-2 group-hover:underline">{c.name}</span><ClassBadge year={c.gradYear} /></span>
                    <span className="block truncate text-sm text-ink-muted">{work}</span>
                    {c.location && <span className="block truncate text-sm text-ink-muted">{c.location}</span>}
                    <span className="sr-only">View profile</span>
                  </span>
                </button>
                {onMessage && <div className="shrink-0"><Reach short person={c} userId={userId} onMessage={() => onMessage(m)} /></div>}
              </li>
            );
          })}
        </ul>
      )}
      <MemberProfile member={viewing} userId={userId} onClose={() => setViewing(null)} onMessage={onMessage} />
    </div>
  );
}

// "Just now", "12 min ago", "3 hr ago", then the date.
function when(iso) {
  const t = new Date(iso).getTime();
  if (!t) return '';
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const d = new Date(t);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
}

function GroupBoard({ group, posts, canPost, canJoin, author, onChange }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError('');
    try {
      await addGroupPost({ groupId: group.id, author, body });
      setText('');
      onChange();
    } catch {
      setError('Couldn’t post. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id) => {
    setError('');
    try {
      await deleteGroupPost(id);
      setConfirmId(null);
      onChange();
    } catch {
      setError('Couldn’t delete the post. Try again.');
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      {canPost ? (
        <form onSubmit={submit} className="blk cut p-4 space-y-3">
          <div>
            <label htmlFor={`post-${group.id}`} className="label">Post to {group.name}</label>
            <p id={`post-${group.id}-help`} className="-mt-1 mb-2 text-sm text-ink-muted">Anyone on ChapConnect can read posts here.</p>
            <textarea
              id={`post-${group.id}`}
              aria-describedby={`post-${group.id}-help`}
              rows={3}
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="input"
              placeholder="Share news, plan a meetup or ask the group a question."
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            {error && <p role="alert" className="mr-auto text-sm text-bad">{error}</p>}
            <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary btn-sm">{busy ? 'Posting…' : 'Post'}</button>
          </div>
        </form>
      ) : (
        <p className="text-ink-muted">{canJoin ? 'Join the group to post here.' : 'Only alumni who are 18 or older can post in groups.'}</p>
      )}

      {posts.length === 0 ? (
        <ChapEmpty avatar="red:scholar" title="No posts yet">Share news, plan a meetup or ask the group a question.</ChapEmpty>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {posts.map(p => {
              const mine = !!author.id && p.authorId === String(author.id);
              return (
                <motion.li key={p.id} variants={fadeUp} initial="hidden" animate="show" exit="exit" className="card-pro p-4">
                  <div className="flex items-start gap-3">
                    <InitialsAvatar name={p.authorName} seed={p.authorId || p.authorName} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-ink">{p.authorName}</span>
                        <ClassBadge year={p.authorYear} />
                        <time dateTime={p.createdAt} className="text-sm text-ink-muted">{when(p.createdAt)}</time>
                      </p>
                      <p className="mt-1 whitespace-pre-line break-words text-ink">{p.body}</p>
                      {mine && confirmId === p.id && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-ink">Delete this post?</span>
                          <button type="button" onClick={() => remove(p.id)} className="btn btn-danger btn-sm">Delete</button>
                          <button type="button" onClick={() => setConfirmId(null)} className="btn btn-ghost btn-sm">Keep</button>
                        </div>
                      )}
                    </div>
                    {mine && confirmId !== p.id && (
                      <button type="button" onClick={() => setConfirmId(p.id)} className="btn btn-ghost btn-icon shrink-0" aria-label="Delete your post">
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
