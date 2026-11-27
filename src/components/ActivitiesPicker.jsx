import { useState } from 'react';
import { Plus } from 'lucide-react';

// What someone did at Westlake: common teams and clubs as chips, plus their
// own. Shared activities are one of the things Chaps get matched on.
const WESTLAKE_ACTIVITIES = [
  'Football', 'Basketball', 'Baseball', 'Softball', 'Soccer', 'Volleyball', 'Swim & Dive',
  'Track & Field', 'Cross Country', 'Tennis', 'Golf', 'Lacrosse', 'Cheer', 'Dance',
  'Band', 'Orchestra', 'Choir', 'Theatre', 'Debate', 'Student Council', 'Robotics',
  'Yearbook', 'Newspaper', 'National Honor Society', 'Model UN', 'DECA',
];

export default function ActivitiesPicker({ value = [], onChange, id = 'activities' }) {
  const [other, setOther] = useState('');
  const toggle = (a) => onChange(value.includes(a) ? value.filter(v => v !== a) : [...value, a]);
  const addOther = () => {
    const a = other.trim();
    if (a && !value.some(v => v.toLowerCase() === a.toLowerCase())) onChange([...value, a]);
    setOther('');
  };
  const custom = value.filter(v => !WESTLAKE_ACTIVITIES.includes(v));

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="label">What you did at Westlake <span className="font-normal text-ink-faint">(optional)</span></p>
      <div className="flex flex-wrap gap-2">
        {[...WESTLAKE_ACTIVITIES, ...custom].map(a => (
          <button key={a} type="button" className="chip" aria-pressed={value.includes(a)} onClick={() => toggle(a)}>{a}</button>
        ))}
      </div>
      <div className="mt-3 flex gap-2 sm:max-w-sm">
        <label htmlFor={`${id}-other`} className="sr-only">Something else</label>
        <input
          id={`${id}-other`}
          type="text"
          value={other}
          onChange={(e) => setOther(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } }}
          className="input"
          placeholder="Something else? e.g. Key Club"
        />
        <button type="button" onClick={addOther} disabled={!other.trim()} className="btn btn-secondary shrink-0">
          <Plus className="w-4 h-4" /> <span>Add</span>
        </button>
      </div>
    </div>
  );
}
