import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Plus, Users } from 'lucide-react';
import ChapAvatar from './ChapAvatar';
import ClassBadge from './ClassBadge';
import ChapEmpty from './ChapEmpty';
import { buildGroups, groupMembers } from '../utils/affinityGroups';

// Affinity groups: niche communities built from overlapping details. Browse
// them, open one to see who is in it, and join the ones that fit.
export default function GroupsView({ matches, joined = [], onToggleJoin, onMessage, canJoin = true }) {
  const [openId, setOpenId] = useState(null);
  const groups = useMemo(() => {
    const all = buildGroups(matches.map(m => m.candidate));
    return all
      .map(g => ({ ...g, members: groupMembers(g, matches) }))
      .filter(g => g.members.length > 0 || joined.includes(g.id) || g.kind === 'preset')
      .sort((a, b) => Number(joined.includes(b.id)) - Number(joined.includes(a.id)) || b.members.length - a.members.length);
  }, [matches, joined]);
  const open = groups.find(g => g.id === openId);

  if (open) {
    const isIn = joined.includes(open.id);
    return (
      <div className="space-y-6 tab-in">
        <button type="button" onClick={() => setOpenId(null)} className="btn btn-ghost btn-sm -ml-2">
          <ArrowLeft className="w-4 h-4" /> <span>All groups</span>
        </button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-3xl font-semibold tracking-tight text-ink">{open.name}</h2>
            <p className="mt-1 text-ink-muted">{open.blurb}</p>
          </div>
          {canJoin && (
            <button type="button" onClick={() => onToggleJoin(open.id)} className={`btn ${isIn ? 'btn-secondary' : 'btn-primary'}`}>
              {isIn ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isIn ? 'Joined' : 'Join group'}</span>
            </button>
          )}
        </div>
        {open.members.length === 0 ? (
          <ChapEmpty avatar="blue:scholar" title="No one here yet">Be the first to join, and Chaps who fit will show up as they sign up.</ChapEmpty>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {open.members.map((m, i) => {
              const c = m.candidate;
              return (
                <li key={c.id || i} className="flex items-center gap-3 bg-surface border border-rule p-3 panel">
                  <ChapAvatar avatar={c.avatar} seed={c.id || c.name} size={40} className="border border-rule" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold text-ink"><span className="truncate">{c.name}</span><ClassBadge year={c.gradYear} /></p>
                    <p className="truncate text-sm text-ink-muted">{[c.primaryCareer !== 'Professional' && c.primaryCareer, c.company].filter(Boolean).join(' at ') || c.primarySchool}</p>
                  </div>
                  {onMessage && <button type="button" onClick={() => onMessage(m)} className="btn btn-secondary btn-sm shrink-0">Message</button>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 tab-in">
      <div>
        <h2 className="font-heading text-3xl font-semibold tracking-tight text-ink">Groups</h2>
        <p className="mt-1 text-ink-muted">Smaller circles of Chaps with something specific in common.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map(g => {
          const isIn = joined.includes(g.id);
          return (
            <li key={g.id}>
              <button type="button" onClick={() => setOpenId(g.id)} className="lift flex h-full w-full flex-col items-start gap-3 bg-surface border border-rule p-5 text-left panel cursor-pointer">
                <span className="flex w-full items-start justify-between gap-3">
                  <span className="font-semibold text-ink">{g.name}</span>
                  {isIn && <span className="shrink-0 text-xs font-medium text-action-text">Joined</span>}
                </span>
                <span className="text-sm text-ink-muted">{g.blurb}</span>
                <span className="mt-auto flex items-center gap-3 pt-1">
                  <span className="flex -space-x-2" aria-hidden="true">
                    {g.members.slice(0, 4).map((m, i) => (
                      <ChapAvatar key={m.candidate.id || i} avatar={m.candidate.avatar} seed={m.candidate.id || m.candidate.name} size={26} className="border-2 border-surface" />
                    ))}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                    <Users className="w-4 h-4" strokeWidth={1.75} />
                    {g.members.length} {g.members.length === 1 ? 'Chap' : 'Chaps'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
