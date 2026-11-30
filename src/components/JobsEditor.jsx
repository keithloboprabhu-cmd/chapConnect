import { useState } from 'react';
import { ClipboardPaste, Plus, X } from 'lucide-react';
import { parseExperience } from '../utils/jobs';

// Earlier jobs, as a short repeatable list, with a box to paste a LinkedIn or resume
// Experience section and have it filled in.
export default function JobsEditor({ jobs = [], onChange, title = 'Earlier jobs' }) {
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [note, setNote] = useState('');

  const update = (i, key, value) => onChange(jobs.map((j, idx) => (idx === i ? { ...j, [key]: value } : j)));
  const remove = (i) => onChange(jobs.filter((_, idx) => idx !== i));
  const add = () => onChange([...jobs, { role: '', company: '', start: '', end: '' }]);

  const importPasted = () => {
    const found = parseExperience(pasted);
    if (found.length === 0) { setNote("Couldn't find any jobs in that. Each job needs its dates, like “June 2022 – Present”, or add them by hand below."); return; }
    onChange([...jobs.filter(j => j.role || j.company), ...found.map(j => ({ ...j, current: false }))]);
    setNote(`Added ${found.length} ${found.length === 1 ? 'job' : 'jobs'}. Check them below.`);
    setPasted('');
    setPasting(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label mb-0">{title} <span className="font-normal text-ink-faint">(optional)</span></p>
        <button type="button" onClick={() => setPasting(p => !p)} className="btn btn-ghost btn-sm">
          <ClipboardPaste className="w-4 h-4" strokeWidth={1.75} />
          <span>Paste from LinkedIn or Resume</span>
        </button>
      </div>

      {pasting && (
        <div className="space-y-2 border border-rule bg-sunken p-3 panel">
          <label htmlFor="li-paste" className="text-sm text-ink-muted">Paste your LinkedIn Experience section or your whole resume. We'll pick out each job's title, company and years.</label>
          <textarea id="li-paste" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} className="input bg-surface" placeholder={'Software Engineer\nGoogle · Full-time\n2021 - Present'} />
          <button type="button" onClick={importPasted} disabled={!pasted.trim()} className="btn btn-secondary btn-sm">Add these jobs</button>
        </div>
      )}
      {note && <p role="status" className="text-sm text-ink-muted">{note}</p>}

      {jobs.map((j, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_5.5rem_5.5rem_auto] items-center">
          <input aria-label={`Job ${i + 1} title`} className="input" placeholder="Title" value={j.role || ''} onChange={(e) => update(i, 'role', e.target.value)} />
          <input aria-label={`Job ${i + 1} company`} className="input" placeholder="Company" value={j.company || ''} onChange={(e) => update(i, 'company', e.target.value)} />
          <input aria-label={`Job ${i + 1} start year`} className="input tabular" inputMode="numeric" maxLength={4} placeholder="From" value={j.start || ''} onChange={(e) => update(i, 'start', e.target.value.replace(/\D/g, ''))} />
          <input aria-label={`Job ${i + 1} end year`} className="input tabular" inputMode="numeric" maxLength={4} placeholder="To" value={j.end || ''} onChange={(e) => update(i, 'end', e.target.value.replace(/\D/g, ''))} />
          <button type="button" onClick={() => remove(i)} aria-label={`Remove job ${i + 1}`} className="btn btn-ghost btn-icon justify-self-end">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}

      <button type="button" onClick={add} className="btn btn-secondary btn-sm">
        <Plus className="w-4 h-4" /> <span>Add a job</span>
      </button>
    </div>
  );
}
