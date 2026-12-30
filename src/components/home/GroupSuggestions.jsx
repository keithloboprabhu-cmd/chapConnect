import { useState } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { GroupIcon } from '../GroupsView';

/**
 * Up to three groups that fit the profile you just filled in, each joined in
 * one press. They stay put once joined, so the row can say so.
 */
export default function GroupSuggestions({ list, joined, onToggleJoin, onOpenGroup, onBrowse }) {
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState({ id: null, text: '' });

  const join = async (g) => {
    if (busy) return;
    setBusy(g.id);
    setNote({ id: null, text: '' });
    const saved = await onToggleJoin(g.id);
    setBusy(null);
    setNote({ id: g.id, text: saved ? `You joined ${g.name}.` : 'That didn’t save. Try again.' });
  };

  return (
    <section aria-labelledby="home-groups">
      <h2 id="home-groups">Groups that fit you</h2>
      <p className="lead">Join one and it’s saved under your groups, where you can see who’s in it and post.</p>
      <ul className="fits">
        {list.map(({ group: g, why }) => {
          const isIn = joined.includes(g.id);
          return (
            <li key={g.id} className="card-pro">
              <GroupIcon group={g} />
              <div className="what">
                <h3>{g.name}</h3>
                <p>{why}. {g.members.length} other Chaps fit too.</p>
                {note.id === g.id && !isIn && <p className="err">{note.text}</p>}
              </div>
              {isIn ? (
                <button type="button" className="btn btn-secondary" onClick={() => onOpenGroup(g.id)}>
                  <Check className="h-4 w-4" aria-hidden="true" />Joined<span className="sr-only">. Open {g.name}</span>
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" aria-disabled={busy === g.id || undefined} onClick={() => join(g)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />Join<span className="sr-only"> {g.name}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="quiet see" onClick={onBrowse}>See all groups <ArrowRight className="inline h-4 w-4" aria-hidden="true" /></button>
      <p className="sr-only" role="status">{note.text}</p>
    </section>
  );
}
