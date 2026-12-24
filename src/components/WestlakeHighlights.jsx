import { X } from 'lucide-react';
import AddField from './ui/AddField';
import {
  ACTIVITY_GROUPS, CLASS_GROUPS, MAX_ACTIVITIES, MAX_CLASSES, HIGHLIGHT_MAX,
} from '../utils/westlakeHighlights';

// The Westlake part of a profile: up to five involvements, up to three
// classes (both required) and one optional line about a standout moment.
// `dense` tightens the spacing and drops the per-list "press Enter" hint, for
// onboarding, which says it once above the lists so the step fits one screen.
export default function WestlakeHighlights({ value = {}, onChange, showHighlight = true, id = 'wh', dense = false }) {
  const activities = value.activities || [];
  const classes = value.classes || [];
  const highlight = value.highlight || '';
  const set = (patch) => onChange({ activities, classes, highlight, ...patch });

  return (
    <div className={dense ? 'space-y-5' : 'space-y-8'}>
      <Involvements id={`${id}-acts`} value={activities} onChange={(v) => set({ activities: v })} dense={dense} />
      <PickedList
        dense={dense}
        id={`${id}-classes`}
        legend="Classes you loved"
        groups={CLASS_GROUPS}
        max={MAX_CLASSES}
        value={classes}
        onChange={(v) => set({ classes: v })}
        requiredMessage="Add at least one class you liked."
      />
      {showHighlight && (
        <div>
          <label htmlFor={`${id}-highlight`} className="label">
            One Westlake highlight <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <input
            id={`${id}-highlight`}
            type="text"
            maxLength={HIGHLIGHT_MAX}
            value={highlight}
            onChange={(e) => set({ highlight: e.target.value })}
            className="input"
            placeholder="e.g. Being the lead in the spring musical or 2022 HOSA State Competition"
            aria-describedby={`${id}-highlight-help`}
          />
          <p id={`${id}-highlight-help`} className={`${dense ? 'mt-1.5' : 'mt-2'} flex justify-between gap-4 text-sm text-ink-faint`}>
            <span>A role, an award or a moment.</span>
            <span className="tabular shrink-0">{highlight.length}/{HIGHLIGHT_MAX}</span>
          </p>
        </div>
      )}
    </div>
  );
}

// Sports, arts and clubs, each its own dropdown, sharing one list of up to five.
export function Involvements({ id = 'involvements', value = [], onChange, dense = false }) {
  return (
    <PickedList
      dense={dense}
      id={id}
      legend="Involvements"
      groups={ACTIVITY_GROUPS}
      max={MAX_ACTIVITIES}
      value={value}
      onChange={onChange}
      requiredMessage="Add at least one involvement: a sport, an art or a club."
    />
  );
}

function PickedList({ id, legend, groups, max, value, onChange, requiredMessage, dense = false }) {
  const full = value.length >= max;
  const add = (item) => { if (!full) onChange([...value, item]); };
  const remove = (item) => onChange(value.filter((v) => v !== item));

  return (
    <fieldset>
      <legend className="label flex w-full items-baseline justify-between gap-4">
        <span>{legend} <span className="font-normal text-ink-faint">(up to {max})</span></span>
        <span className="tabular text-sm font-normal text-ink-faint" aria-live="polite">{value.length} of {max}</span>
      </legend>
      {!dense && <p className="-mt-0.5 mb-3 text-sm text-ink-faint">Type one and press Enter.</p>}
      <div className={`grid gap-3 ${groups.length > 1 ? 'sm:grid-cols-3' : 'sm:max-w-sm'}`}>
        {groups.map((g, i) => (
          <AddField
            key={g.label}
            id={`${id}-${i}`}
            label={g.label}
            hideLabel={groups.length === 1}
            exclude={value}
            onAdd={add}
            disabled={full}
            placeholder={full ? `That's ${max}` : g.placeholder}
            // One message, on the first field, when nothing has been added yet.
            validityMessage={i === 0 && value.length === 0 ? requiredMessage : ''}
          />
        ))}
      </div>
      {value.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Your ${legend.toLowerCase()}`}>
          {value.map((item) => (
            <li key={item}>
              <button
                type="button"
                className="chip gap-1.5"
                aria-pressed="true"
                aria-label={`Remove ${item}`}
                onClick={() => remove(item)}
              >
                <span>{item}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {full && <p className="mt-2 text-sm text-ink-faint">That's {max}. Remove one to add another.</p>}
    </fieldset>
  );
}
